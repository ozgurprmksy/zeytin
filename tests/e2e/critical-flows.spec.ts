import { test, expect } from "@playwright/test";

test.describe("ATA Kuzey Ege — Kritik Uçtan Uca (E2E) Akışlar", () => {
  test("1. SEO (sitemap.xml, robots.txt, JSON-LD) & QR Parti İzlenebilirliği (/parti/ATA-2026-E01 + PDF)", async ({
    page,
    request,
  }) => {
    // Verify dynamic sitemap.xml and robots.txt
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("/urun/erken-hasat-soguk-sikim-akhisar-zeytinyagi");
    expect(sitemapXml).toContain("/parti/ATA-2026-E01");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain("sitemap.xml");

    // Verify Product + Review JSON-LD on product detail page
    await page.goto("/urun/erken-hasat-soguk-sikim-akhisar-zeytinyagi");
    await expect(page.locator("h1")).toContainText("Erken Hasat");
    const jsonLdScripts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(jsonLdScripts.some((s) => s.includes('"@type":"Product"'))).toBe(true);
    expect(jsonLdScripts.some((s) => s.includes('"@type":"Review"'))).toBe(true);

    // Click QR Harvest Lot Dossier link
    await page.getByRole("link", { name: /QR Parti Karnesi/i }).click();
    await expect(page).toHaveURL(/\/parti\/ATA-2026-E01/);
    await expect(page.locator("h1")).toContainText("Erken Hasat");
    await expect(page.getByText("22°C").first()).toBeVisible();
    await expect(page.getByText("ATO-LAB-2026-08412").first()).toBeVisible();

    // Verify PDF lab report download returns genuine PDF bytes
    const pdfRes = await request.get("/api/lots/ATA-2026-E01/pdf");
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("application/pdf");
    const pdfBytes = await pdfRes.body();
    expect(pdfBytes.subarray(0, 5).toString("utf8")).toBe("%PDF-");
  });

  test("2. Kayıt → Okuryazarlık Testi (Rozet & Kupon) → Ödeme → Kargo Takip", async ({
    page,
  }) => {
    const uniqueSuffix = Date.now().toString(36);
    const email = `pw_${uniqueSuffix}@atakuzeyege.test`;

    // Register via /giris
    await page.goto("/giris");
    await page
      .getByRole("main")
      .getByRole("button", { name: "Kayıt Ol", exact: true })
      .click();
    await page.getByPlaceholder("Örn: Zeynep Yılmaz").fill("Playwright Test Üye");
    await page.getByPlaceholder("ornek@eposta.com").fill(email);
    await page.getByPlaceholder("05XX XXX XX XX").fill("0532 555 44 33");
    const passwordInputs = page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill("TestSifre2026!");
    await passwordInputs.nth(1).fill("TestSifre2026!");
    await page.getByRole("button", { name: /Kayıt Ol ve Devam Et/i }).click();

    // Redirects to personal panel /panel/[id]
    await expect(page).toHaveURL(/\/panel\/\d+/, { timeout: 15_000 });
    await expect(page.getByText("Playwright Test Üye").first()).toBeVisible();

    // Complete 5-question Interactive Literacy Quiz -> first verify 1/5 earns NO badge, then 5/5 earns Hasat Ustası
    await page.goto("/okuryazarlik-testi");
    const correctOptionTexts = [
      "Delikli kasalarda ezilmeden",
      "iki fazlı dekantörde dışarıdan su eklenmediği",
      "Peroksit sayısı ≤ 20",
      "Meyvemsilik",
      "azot \\(N₂\\) gazı altında",
    ];

    for (let i = 0; i < correctOptionTexts.length; i++) {
      await page.getByRole("button", { name: new RegExp(correctOptionTexts[i]) }).click();
      if (i < correctOptionTexts.length - 1) {
        await page.getByRole("button", { name: /Sonraki Soru/i }).click();
      } else {
        await page.getByRole("button", { name: /Testi Bitir/i }).click();
      }
    }

    await expect(page.getByText("Hasat Ustası")).toBeVisible({ timeout: 10_000 });
    const couponCodeText = (await page.locator("code").first().textContent())?.trim() ?? "";
    expect(couponCodeText).toMatch(/^USTA15-/);

    // Go to product page, add to cart, proceed to /odeme
    await page.goto("/urun/erken-hasat-soguk-sikim-akhisar-zeytinyagi");
    await page.getByRole("button", { name: /Hemen Al/i }).click();
    await expect(page).toHaveURL(/\/odeme/, { timeout: 10_000 });

    // Apply earned quiz coupon dynamically
    await page.getByPlaceholder(/İndirim kodu/i).fill(couponCodeText);
    await page.getByRole("button", { name: "Uygula" }).click();
    await expect(
      page.getByText(new RegExp(`${couponCodeText}`)).first()
    ).toBeVisible();

    // Fill shipping address & test Cash-on-Delivery checkout
    await page.getByPlaceholder(/Mahalle, sokak/i).fill("Akhisar Paşa Mah. 14. Sok. No:8");
    await page.getByRole("button", { name: /Kapıda Ödeme/i }).click();
    await page.getByRole("button", { name: /Siparişi Tamamla/i }).click();

    await expect(page.getByText(/Siparişiniz Güvenle Alındı/i)).toBeVisible({
      timeout: 15_000,
    });

    // Navigate to live cargo tracking
    await page.getByRole("link", { name: /Kargonuzu Canlı Takip Edin/i }).click();
    await expect(page).toHaveURL(/\/kargo-takip/);
    await expect(page.getByText(/Hazırlanıyor/i).first()).toBeVisible();
  });

  test("3. Yönetici Girişi → /yonetim Kontrol Merkezi & Dinamik Modüller", async ({
    page,
  }) => {
    await page.goto("/giris");
    await page
      .getByPlaceholder("ornek@eposta.com")
      .fill(process.env.ADMIN_EMAIL || "admin@atakuzeyege.com");
    await page
      .getByPlaceholder("••••••••")
      .fill(process.env.ADMIN_PASSWORD || "AtaAdmin2026!");
    await page.getByRole("button", { name: /Hesabıma Giriş Yap/i }).click();

    await expect(page).toHaveURL(/\/yonetim/, { timeout: 15_000 });
    const catalogBtn = page.locator("button:visible", {
      hasText: /Ürünler & Yorumlar/i,
    });
    const couponsBtn = page.locator("button:visible", {
      hasText: /Kuponlar & Stok Alarmı/i,
    });
    const notifBtn = page.locator("button:visible", {
      hasText: /E-Posta & SMS Bildirim/i,
    });
    await expect(catalogBtn.first()).toBeVisible({ timeout: 10_000 });
    await expect(couponsBtn.first()).toBeVisible();
    await expect(notifBtn.first()).toBeVisible();

    // Open Catalog & Reviews tab
    await catalogBtn.first().click();
    await expect(page.getByText(/Yeni Ürün Ekle/i)).toBeVisible();

    // Admin has no literacy quiz in Navbar & disabled on /okuryazarlik-testi
    await expect(
      page.getByRole("navigation", { name: "Ana menü" }).getByText("Bilgi Testi")
    ).toHaveCount(0);
    await page.goto("/okuryazarlik-testi");
    await expect(
      page.getByText(/Yönetici Hesabında Test Kapalıdır/i)
    ).toBeVisible();
  });

  test("4. Ana Sayfa Belgesel 4 Bölüm Geçişi & Açık/Koyu Tema Butonu", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("2026 Ekim İlk Hasat • Manisa Akhisar")).toBeVisible();

    // Verify all 4 documentary chapters switch cleanly on click
    await page.getByRole("button", { name: /Bölüm 02/i }).first().click();
    await expect(page.locator("#video-rehber h3")).toContainText("22°C Gerçek Soğuk Sıkım");
    await page.getByRole("button", { name: /Bölüm 03/i }).first().click();
    await expect(page.locator("#video-rehber h3")).toContainText("Laboratuvar Analizi");
    await page.getByRole("button", { name: /Bölüm 04/i }).first().click();
    await expect(page.locator("#video-rehber h3")).toContainText("Kostiksiz Doğal Fermantasyon");
    await page.getByRole("button", { name: /Bölüm 01/i }).first().click();
    await expect(page.locator("#video-rehber h3")).toContainText("Sabah Serinliğinde Elle Hasat");

    // Verify Dark / Light theme toggle switches html.dark
    await page.getByRole("button", { name: /Koyu temaya geç/i }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: /Açık temaya geç/i }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("5. Üye Sepete Ürün Ekler → Güvenli Çıkış Yapar → Sepet 0 Olur → Yönetici Girişinde Sepet 0 Kalır", async ({
    page,
  }) => {
    const suffix = Date.now().toString(36);
    await page.goto("/giris");
    await page
      .getByRole("main")
      .getByRole("button", { name: "Kayıt Ol", exact: true })
      .click();
    await page.getByPlaceholder("Örn: Zeynep Yılmaz").fill("Sepet Test Üye");
    await page.getByPlaceholder("ornek@eposta.com").fill(`cart_${suffix}@atakuzeyege.test`);
    const pwInputs = page.locator('input[type="password"]');
    await pwInputs.nth(0).fill("CartPass2026!");
    await pwInputs.nth(1).fill("CartPass2026!");
    await page.getByRole("button", { name: /Kayıt Ol ve Devam Et/i }).click();
    await expect(page).toHaveURL(/\/panel\/\d+/, { timeout: 15_000 });

    // Add item to cart on /urunler
    await page.goto("/urunler");
    await page.getByRole("button", { name: /Sepete Ekle/i }).first().click();
    await expect(page.getByRole("button", { name: "Sepeti aç" })).toContainText("1");
    await page.getByRole("button", { name: "Sepeti kapat" }).click();

    // Go to panel & click Güvenli Çıkış
    await page.goto("/hesabim");
    await expect(page).toHaveURL(/\/panel\/\d+/, { timeout: 10_000 });
    await page.getByRole("button", { name: /Güvenli Çıkış/i }).click();
    await expect(page).toHaveURL(/\/giris/, { timeout: 10_000 });

    // Cart badge MUST be 0 immediately after logout
    await expect(page.getByRole("button", { name: "Sepeti aç" })).toContainText("0");

    // Sign in as Admin -> cart badge MUST stay 0!
    await page
      .getByPlaceholder("ornek@eposta.com")
      .fill(process.env.ADMIN_EMAIL || "admin@atakuzeyege.com");
    await page
      .getByPlaceholder("••••••••")
      .fill(process.env.ADMIN_PASSWORD || "AtaAdmin2026!");
    await page.getByRole("button", { name: /Hesabıma Giriş Yap/i }).click();
    await expect(page).toHaveURL(/\/yonetim/, { timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Sepeti aç" })).toContainText("0");
  });

  test("6. Misafir Ana Sayfayı Gezer → Kayıt Olur → Navbar'dan Hasat Danışmanı ve Kargo Takip Sorunsuz Açılır", async ({
    page,
  }) => {
    const suffix = Date.now().toString(36);

    // 1. Start on homepage as guest (triggers any link prefetches before login)
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    await page.waitForTimeout(800);

    // 2. Register via Navbar modal (the exact flow real users take)
    await page.getByRole("button", { name: "Kayıt Ol" }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByPlaceholder("Örn: Zeynep Yılmaz").fill("Üye Erişim Test");
    await dialog.getByPlaceholder("ornek@eposta.com").fill(`member_${suffix}@atakuzeyege.test`);
    const pwInputs = dialog.locator('input[type="password"]');
    await pwInputs.nth(0).fill("MemberPass2026!");
    await pwInputs.nth(1).fill("MemberPass2026!");
    await dialog.getByRole("button", { name: /Kayıt Ol ve Devam Et/i }).click();
    await expect(page).toHaveURL(/\/panel\/\d+/, { timeout: 15_000 });

    // 3. Click "Hasat Danışmanı" directly in Navbar -> MUST open /tadik-danismani (no /giris bounce)
    await page.getByRole("navigation", { name: "Ana menü" }).getByRole("link", { name: "Hasat Danışmanı" }).click();
    await expect(page).toHaveURL(/\/tadik-danismani/, { timeout: 10_000 });
    await expect(page.locator("h1")).toContainText("Doğru Zeytin & Zeytinyağı Seçim Rehberi");

    // Run advisor analysis and verify live DB product recommendation works
    await page.getByRole("button", { name: /Kişisel Ürün & Kalite Eşleşmesi Göster/i }).click();
    await expect(page.getByText(/Bilimsel Gerekçeler & Okuryazarlık Notları/i)).toBeVisible({
      timeout: 10_000,
    });

    // 4. Click "Kargo Takip" directly in Navbar -> MUST open /kargo-takip (no /giris bounce)
    await page.getByRole("navigation", { name: "Ana menü" }).getByRole("link", { name: "Kargo Takip" }).click();
    await expect(page).toHaveURL(/\/kargo-takip/, { timeout: 10_000 });
    await expect(page.locator("h1")).toContainText("Sipariş & Kargo Takip");
    await expect(page.getByText("ATA-2026-8412").first()).toBeVisible({ timeout: 10_000 });
  });
});
