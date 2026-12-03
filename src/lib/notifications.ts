import { ensureSchema, getPool } from "@/lib/db";
import { OrderRecord } from "@/types/store";

export interface NotificationResult {
  channel: "email" | "sms";
  provider: string;
  status: "sent" | "simulated" | "failed";
  error?: string;
}

export function getAppBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");

  return (configured || "https://kurszeytin.vercel.app").replace(/\/$/, "");
}

function normalizeTurkishPhoneForNetgsm(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.startsWith("90") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 11) return `9${digits}`;
  if (digits.length === 10 && digits.startsWith("5")) return `90${digits}`;
  return digits;
}

async function logNotification(params: {
  channel: "email" | "sms";
  eventType: string;
  recipient: string;
  subject: string;
  body: string;
  provider: string;
  status: "sent" | "simulated" | "failed";
  errorMessage?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await ensureSchema();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO notifications (
        channel, event_type, recipient, subject, body, provider, status, error_message, metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
      `,
      [
        params.channel,
        params.eventType,
        params.recipient,
        params.subject,
        params.body,
        params.provider,
        params.status,
        params.errorMessage ?? null,
        JSON.stringify(params.metadata ?? {}),
      ]
    );
  } catch (err) {
    console.error("Failed to log notification:", err);
  }
}

export async function sendEmailNotification(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  eventType: string;
  metadata?: Record<string, unknown>;
}): Promise<NotificationResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "ATA Kuzey Ege <bildirim@atakuzeyege.com>";

  if (!params.to || !params.to.includes("@")) {
    return {
      channel: "email",
      provider: "resend",
      status: "failed",
      error: "Geçersiz e-posta adresi",
    };
  }

  if (!apiKey) {
    await logNotification({
      channel: "email",
      eventType: params.eventType,
      recipient: params.to,
      subject: params.subject,
      body: params.text,
      provider: "simulated-resend",
      status: "simulated",
      metadata: params.metadata,
    });
    return {
      channel: "email",
      provider: "simulated-resend",
      status: "simulated",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => `HTTP ${res.status}`);
      await logNotification({
        channel: "email",
        eventType: params.eventType,
        recipient: params.to,
        subject: params.subject,
        body: params.text,
        provider: "resend",
        status: "failed",
        errorMessage: errText.slice(0, 300),
        metadata: params.metadata,
      });
      return {
        channel: "email",
        provider: "resend",
        status: "failed",
        error: errText,
      };
    }

    await logNotification({
      channel: "email",
      eventType: params.eventType,
      recipient: params.to,
      subject: params.subject,
      body: params.text,
      provider: "resend",
      status: "sent",
      metadata: params.metadata,
    });
    return { channel: "email", provider: "resend", status: "sent" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Resend ağ hatası";
    await logNotification({
      channel: "email",
      eventType: params.eventType,
      recipient: params.to,
      subject: params.subject,
      body: params.text,
      provider: "resend",
      status: "failed",
      errorMessage: msg.slice(0, 300),
      metadata: params.metadata,
    });
    return {
      channel: "email",
      provider: "resend",
      status: "failed",
      error: msg,
    };
  }
}

export async function sendSmsNotification(params: {
  phone: string;
  message: string;
  eventType: string;
  metadata?: Record<string, unknown>;
}): Promise<NotificationResult> {
  const normalizedPhone = normalizeTurkishPhoneForNetgsm(params.phone);
  if (normalizedPhone.length < 10) {
    return {
      channel: "sms",
      provider: "netgsm",
      status: "failed",
      error: "Geçersiz telefon numarası",
    };
  }

  const usercode = process.env.NETGSM_USERCODE?.trim();
  const password = process.env.NETGSM_PASSWORD?.trim();
  const msgheader = process.env.NETGSM_MSGHEADER?.trim();

  if (!usercode || !password || !msgheader) {
    await logNotification({
      channel: "sms",
      eventType: params.eventType,
      recipient: params.phone,
      subject: "Netgsm SMS",
      body: params.message,
      provider: "simulated-netgsm",
      status: "simulated",
      metadata: params.metadata,
    });
    return {
      channel: "sms",
      provider: "simulated-netgsm",
      status: "simulated",
    };
  }

  try {
    const url = new URL("https://api.netgsm.com.tr/sms/send/get");
    url.searchParams.set("usercode", usercode);
    url.searchParams.set("password", password);
    url.searchParams.set("gsmno", normalizedPhone);
    url.searchParams.set("message", params.message);
    url.searchParams.set("msgheader", msgheader);
    url.searchParams.set("dil", "TR");

    const res = await fetch(url.toString(), { method: "GET" });
    const bodyText = (await res.text()).trim();
    const isSuccess = res.ok && (bodyText.startsWith("00") || bodyText.startsWith("01") || bodyText.startsWith("02"));

    await logNotification({
      channel: "sms",
      eventType: params.eventType,
      recipient: params.phone,
      subject: `Netgsm SMS (${msgheader})`,
      body: params.message,
      provider: "netgsm",
      status: isSuccess ? "sent" : "failed",
      errorMessage: isSuccess ? null : `Netgsm yanıtı: ${bodyText.slice(0, 120)}`,
      metadata: params.metadata,
    });

    return {
      channel: "sms",
      provider: "netgsm",
      status: isSuccess ? "sent" : "failed",
      error: isSuccess ? undefined : bodyText,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Netgsm bağlantı hatası";
    await logNotification({
      channel: "sms",
      eventType: params.eventType,
      recipient: params.phone,
      subject: "Netgsm SMS",
      body: params.message,
      provider: "netgsm",
      status: "failed",
      errorMessage: msg.slice(0, 300),
      metadata: params.metadata,
    });
    return {
      channel: "sms",
      provider: "netgsm",
      status: "failed",
      error: msg,
    };
  }
}

export async function notifyOrderReceived(order: OrderRecord): Promise<void> {
  const baseUrl = getAppBaseUrl();
  const trackUrl = `${baseUrl}/kargo-takip?kod=${encodeURIComponent(order.orderNumber)}`;
  const subject = `Siparişiniz Alındı (#${order.orderNumber}) — ATA Kuzey Ege`;
  const text = `Merhaba ${order.customerName}, ${order.orderNumber} numaralı siparişiniz (${order.totalAmount} TL) alındı. 3 saatlik taze dolum & kırılmaz paketleme sürecine alındı. Tahmini teslimat: ${order.estimatedDelivery}. Takip: ${trackUrl}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1E201D;background:#FAF8F3;padding:24px;border-radius:16px;border:1px solid #E5DFD2;">
      <h2 style="color:#2E3D2D;margin-top:0;">Siparişiniz Güvenle Alındı</h2>
      <p>Merhaba <strong>${order.customerName}</strong>,</p>
      <p><strong>${order.orderNumber}</strong> numaralı siparişiniz Manisa Akhisar tesisimizde hazırlık sırasına alındı. 3 saat içinde dolumu tamamlanıp otomatik olarak kargoya verilecektir.</p>
      <p><strong>Toplam Tutar:</strong> ${order.totalAmount} TL<br/><strong>Tahmini Teslimat:</strong> ${order.estimatedDelivery}</p>
      <p><a href="${trackUrl}" style="display:inline-block;background:#2E3D2D;color:#FAF8F3;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold;">Siparişi Canlı Takip Et</a></p>
    </div>
  `;

  await Promise.allSettled([
    sendEmailNotification({
      to: order.email,
      subject,
      text,
      html,
      eventType: "order_received",
      metadata: { orderNumber: order.orderNumber },
    }),
    order.phone
      ? sendSmsNotification({
          phone: order.phone,
          message: `ATA Kuzey Ege: ${order.orderNumber} nolu siparisiniz alindi. 3 saat icinde kargoya verilecektir. Takip: ${trackUrl}`,
          eventType: "order_received",
          metadata: { orderNumber: order.orderNumber },
        })
      : Promise.resolve(),
  ]);
}

export async function notifyOrderShipped(
  order: OrderRecord,
  isEarlyByAdmin: boolean
): Promise<void> {
  const baseUrl = getAppBaseUrl();
  const trackUrl = `${baseUrl}/kargo-takip?kod=${encodeURIComponent(order.orderNumber)}`;
  const earlyLabel = isEarlyByAdmin
    ? "Erken Hazırlandı & Kargoya Verildi"
    : "3 Saatlik Hazırlık Tamamlandı — Kargoya Verildi";
  const subject = `Siparişiniz Kargoda (#${order.orderNumber}) — ATA Kuzey Ege`;
  const text = `Merhaba ${order.customerName}, ${order.orderNumber} numaralı siparişiniz kargoya verildi (${earlyLabel}). Kargo Takip Kodu: ${order.trackingCode}. Tahmini Varış: ${order.estimatedDelivery}. Canlı Takip: ${trackUrl}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1E201D;background:#FAF8F3;padding:24px;border-radius:16px;border:1px solid #E5DFD2;">
      <h2 style="color:#2E3D2D;margin-top:0;">Siparişiniz Yola Çıktı!</h2>
      <p>Merhaba <strong>${order.customerName}</strong>,</p>
      <p><strong>${order.orderNumber}</strong> numaralı siparişiniz (${earlyLabel}) kargo aracına teslim edildi.</p>
      <p><strong>Takip Kodu:</strong> ${order.trackingCode}<br/><strong>Rota:</strong> ${order.originCity || "Akhisar / Manisa"} → ${order.city}<br/><strong>Tahmini Teslimat:</strong> ${order.estimatedDelivery}</p>
      <p><a href="${trackUrl}" style="display:inline-block;background:#B88A3B;color:#ffffff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold;">Kargoyu Canlı Takip Et</a></p>
    </div>
  `;

  await Promise.allSettled([
    sendEmailNotification({
      to: order.email,
      subject,
      text,
      html,
      eventType: isEarlyByAdmin ? "order_shipped_early" : "order_shipped_auto",
      metadata: {
        orderNumber: order.orderNumber,
        trackingCode: order.trackingCode,
      },
    }),
    order.phone
      ? sendSmsNotification({
          phone: order.phone,
          message: `ATA Kuzey Ege: ${order.orderNumber} nolu siparisiniz kargoya verildi! Takip Kodu: ${order.trackingCode}. Canli takip: ${trackUrl}`,
          eventType: isEarlyByAdmin ? "order_shipped_early" : "order_shipped_auto",
          metadata: { orderNumber: order.orderNumber },
        })
      : Promise.resolve(),
  ]);
}

export async function notifyAdminLowStock(
  items: {
    variantId: string;
    productName: string;
    variantLabel: string;
    stock: number;
    minThreshold: number;
  }[]
): Promise<void> {
  if (items.length === 0) return;
  const adminEmail = (
    process.env.ADMIN_ALERT_EMAIL ||
    process.env.ADMIN_EMAIL ||
    "admin@atakuzeyege.com"
  ).toLowerCase();
  const adminPhone = process.env.ADMIN_ALERT_PHONE || "0850 302 19 84";

  const summaryLines = items
    .map(
      (i) =>
        `• ${i.productName} (${i.variantLabel}): Kalan ${i.stock} adet (Eşik: ${i.minThreshold})`
    )
    .join("\n");

  const subject = `Kritik Stok Uyarısı (${items.length} Ürün) — ATA Kuzey Ege`;
  const text = `Yönetici Uyarısı: Aşağıdaki ürün varyantları kritik stok eşiğine düştü:\n${summaryLines}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1E201D;background:#FFF7ED;padding:24px;border-radius:16px;border:1px solid #FDBA74;">
      <h2 style="color:#9A3412;margin-top:0;">Kritik Stok Uyarısı</h2>
      <p>Son sipariş sonrasında aşağıdaki varyantlar kritik stok eşiğinin altına düştü:</p>
      <ul>${items
        .map(
          (i) =>
            `<li><strong>${i.productName} (${i.variantLabel})</strong>: Kalan <strong>${i.stock}</strong> adet (Eşik: ${i.minThreshold})</li>`
        )
        .join("")}</ul>
      <p><a href="${getAppBaseUrl()}/yonetim" style="display:inline-block;background:#2E3D2D;color:#FAF8F3;padding:10px 20px;border-radius:999px;text-decoration:none;font-weight:bold;">Yönetici Panelinden Stok Ekle</a></p>
    </div>
  `;

  await Promise.allSettled([
    sendEmailNotification({
      to: adminEmail,
      subject,
      text,
      html,
      eventType: "low_stock_alert",
      metadata: { items },
    }),
    sendSmsNotification({
      phone: adminPhone,
      message: `ATA Stok Uyarisi: ${items.map((i) => `${i.productName} ${i.variantLabel} (${i.stock} ad.)`).join(", ")} kritik seviyede!`,
      eventType: "low_stock_alert",
      metadata: { count: items.length },
    }),
  ]);
}

export async function notifyBackInStockSubscribers(params: {
  variantId: string;
  productName: string;
  variantLabel: string;
  productSlug?: string;
}): Promise<number> {
  await ensureSchema();
  const pool = getPool();

  const pending = await pool.query<{
    id: number;
    email: string;
    phone: string;
  }>(
    `
    SELECT id, email, phone
    FROM stock_alerts
    WHERE variant_id = $1 AND notified_at IS NULL
    `,
    [params.variantId]
  );

  if (pending.rows.length === 0) return 0;

  const productUrl = params.productSlug
    ? `${getAppBaseUrl()}/urun/${params.productSlug}`
    : `${getAppBaseUrl()}/urunler`;

  for (const sub of pending.rows) {
    const subject = `Müjde! ${params.productName} Yeniden Stokta — ATA Kuzey Ege`;
    const text = `Beklediğiniz ${params.productName} (${params.variantLabel}) yeniden stoklarımıza girdi! Hemen inceleyin: ${productUrl}`;
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1E201D;background:#FAF8F3;padding:24px;border-radius:16px;border:1px solid #E5DFD2;">
        <h2 style="color:#2E3D2D;margin-top:0;">Beklediğiniz Ürün Yeniden Stokta!</h2>
        <p><strong>${params.productName}</strong> (${params.variantLabel}) taze dolumla yeniden satışa açıldı.</p>
        <p><a href="${productUrl}" style="display:inline-block;background:#2E3D2D;color:#FAF8F3;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold;">Ürünü Hemen İncele</a></p>
      </div>
    `;

    await Promise.allSettled([
      sendEmailNotification({
        to: sub.email,
        subject,
        text,
        html,
        eventType: "back_in_stock",
        metadata: { variantId: params.variantId },
      }),
      sub.phone
        ? sendSmsNotification({
            phone: sub.phone,
            message: `ATA Kuzey Ege: Beklediginiz ${params.productName} (${params.variantLabel}) yeniden stokta! ${productUrl}`,
            eventType: "back_in_stock",
            metadata: { variantId: params.variantId },
          })
        : Promise.resolve(),
    ]);

    await pool.query(
      `UPDATE stock_alerts SET notified_at = NOW() WHERE id = $1`,
      [sub.id]
    );
  }

  return pending.rows.length;
}

export async function notifyEmailVerification(params: {
  email: string;
  fullName: string;
  verifyUrl: string;
}): Promise<NotificationResult> {
  const subject = "E-posta Adresinizi Doğrulayın — ATA Kuzey Ege";
  const text = `Merhaba ${params.fullName}, ATA Kuzey Ege hesabınızı doğrulamak için bağlantıya tıklayın: ${params.verifyUrl}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1E201D;background:#FAF8F3;padding:24px;border-radius:16px;border:1px solid #E5DFD2;">
      <h2 style="color:#2E3D2D;margin-top:0;">ATA Kuzey Ege&apos;ye Hoş Geldiniz</h2>
      <p>Merhaba <strong>${params.fullName}</strong>,</p>
      <p>E-posta adresinizi doğrulayarak hesabınızı güvence altına alabilirsiniz. Bu bağlantı 24 saat geçerlidir.</p>
      <p><a href="${params.verifyUrl}" style="display:inline-block;background:#2E3D2D;color:#FAF8F3;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold;">E-posta Adresimi Doğrula</a></p>
    </div>
  `;

  return sendEmailNotification({
    to: params.email,
    subject,
    text,
    html,
    eventType: "email_verification",
    metadata: { verifyUrl: params.verifyUrl },
  });
}

export async function notifyPasswordReset(params: {
  email: string;
  fullName: string;
  resetUrl: string;
}): Promise<NotificationResult> {
  const subject = "Şifre Sıfırlama Bağlantınız — ATA Kuzey Ege";
  const text = `Merhaba ${params.fullName}, şifrenizi yenilemek için 30 dakika geçerli bağlantıyı kullanın: ${params.resetUrl}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1E201D;background:#FAF8F3;padding:24px;border-radius:16px;border:1px solid #E5DFD2;">
      <h2 style="color:#2E3D2D;margin-top:0;">Şifre Sıfırlama Talebi</h2>
      <p>Merhaba <strong>${params.fullName}</strong>,</p>
      <p>Hesabınız için şifre sıfırlama talebi aldık. Aşağıdaki bağlantı <strong>30 dakika</strong> boyunca geçerlidir.</p>
      <p><a href="${params.resetUrl}" style="display:inline-block;background:#B88A3B;color:#ffffff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold;">Yeni Şifre Belirle</a></p>
    </div>
  `;

  return sendEmailNotification({
    to: params.email,
    subject,
    text,
    html,
    eventType: "password_reset",
    metadata: { resetUrl: params.resetUrl },
  });
}
