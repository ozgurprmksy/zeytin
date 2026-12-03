"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ThermometerSnowflake,
  Droplets,
  ShieldCheck,
  Sun,
  Flame,
  Wind,
  CheckCircle2,
  XCircle,
  Sparkles,
  Award,
  QrCode,
  BookOpen,
  ArrowRight,
  Clock,
  Leaf,
  FlaskConical,
  MapPin,
} from "lucide-react";
import { SmartImage } from "./SmartImage";
import { useAuth } from "@/context/AuthContext";

interface DocumentaryChapter {
  id: string;
  step: string;
  timecode: string;
  title: string;
  subtitle: string;
  narration: string;
  image: string;
  imageAlt: string;
  telemetry: { label: string; value: string }[];
}

const DOCUMENTARY_CHAPTERS: DocumentaryChapter[] = [
  {
    id: "harvest",
    step: "01",
    timecode: "00:00",
    title: "Sabah Serinliğinde Elle Hasat (Akhisar)",
    subtitle: "Ekim İlk Haftası • Yeşil & Alaca Dönem",
    narration:
      "Manisa Akhisar ovasının rüzgar alan yamaçlarındaki zeytinlerimiz henüz tam olgunlaşmadan, antioksidan polifenol değeri zirvedeyken sabah serinliğinde elle toplanır ve hava alan delikli kasalara yerleştirilir.",
    image: "/images/harvest-grove.jpg",
    imageAlt: "Manisa Akhisar zeytin bahçelerinde elle erken hasat",
    telemetry: [
      { label: "Konum", value: "Akhisar, Manisa" },
      { label: "Hasat Zamanı", value: "06:00 – 10:00" },
      { label: "Kasa Tipi", value: "Delikli Hava Alan" },
    ],
  },
  {
    id: "cold-press",
    step: "02",
    timecode: "00:08",
    title: "4 Saat İçinde 22°C Gerçek Soğuk Sıkım",
    subtitle: "İki Fazlı Kontinü Sistem • Su Eklenmeden",
    narration:
      "Hasat edilen zeytinler bekletilmeden Akhisar tesisimize ulaştırılır. Yasal soğuk sıkım sınırı 27°C olmasına karşın hamur sıcaklığı 22°C'de sabit tutulur; böylece taze çağla aroması ve oleokantal polifenolleri kaybolmaz.",
    image: "/images/hero-olive-oil.jpg",
    imageAlt: "22 derece soğuk sıkım natürel sızma zeytinyağı dökümü",
    telemetry: [
      { label: "Sıkım Isısı", value: "22.0°C (≤ 27°C)" },
      { label: "Bekleme", value: "3.5 Saat" },
      { label: "Yöntem", value: "2 Fazlı Dekantör" },
    ],
  },
  {
    id: "lab-bottling",
    step: "03",
    timecode: "00:16",
    title: "Laboratuvar Analizi & Azotlu Krom Tank",
    subtitle: "ISO/IEC 17025 Akredite Test • UV Korumalı Şişe",
    narration:
      "Her hasat partisi akredite laboratuvarda serbest yağ asitliği (%0.24), peroksit ve UV (K232/K270) testlerinden geçer. Oksijenle temas etmemesi için azot gazlı krom tanklarda dinlendirilip koyu cam şişelere doldurulur.",
    image: "/images/early-harvest-bottle.jpg",
    imageAlt: "ATA koyu cam şişe erken hasat soğuk sıkım zeytinyağı",
    telemetry: [
      { label: "Oleik Asit", value: "%0.24" },
      { label: "Polifenol", value: "415 mg/kg" },
      { label: "Tank", value: "Azot Korumalı N₂" },
    ],
  },
  {
    id: "natural-olives",
    step: "04",
    timecode: "00:24",
    title: "Kostiksiz Doğal Fermantasyon Zeytinler",
    subtitle: "Akhisar Domat & Gemlik • Sadece Kaya Tuzu ve Zaman",
    narration:
      "Akhisar'ın coğrafi işaretli iri etli Domat yeşil zeytinleri taşla kırılıp yalnızca temiz su, kaya tuzu ve Ege limonuyla tatlandırılır. Siyah zeytinlerimiz ise hiçbir boya veya kostik görmeden 8 ay doğal fermantasyonla olgunlaşır.",
    image: "/images/green-olives-jar.jpg",
    imageAlt: "Akhisar taş kırma limon ve kekikli doğal yeşil zeytin",
    telemetry: [
      { label: "Çeşit", value: "Akhisar Domat" },
      { label: "Kimyasal / Kostik", value: "%0 (Kesinlikle Yok)" },
      { label: "Tuz Oranı", value: "%3.2 Az Tuzlu" },
    ],
  },
];

const PROCESS_STAGES = [
  {
    num: "01",
    title: "Elle Hasat",
    metric: "06:30 Sabah",
    detail:
      "Zeytinler ağaca zarar vermeden elle toplanır; dip zeytinleri kesinlikle karıştırılmaz.",
    icon: Leaf,
  },
  {
    num: "02",
    title: "Hızlı Nakliye",
    metric: "≤ 4 Saat",
    detail:
      "Delikli kasalarda kızışma ve oksidasyon başlamadan Akhisar sıkımhanemize gelir.",
    icon: Clock,
  },
  {
    num: "03",
    title: "Soğuk Sıkım",
    metric: "22°C Sabit",
    detail:
      "Yasal 27°C sınırının altında sıkılarak polifenol ve taze çimen aromaları korunur.",
    icon: ThermometerSnowflake,
  },
  {
    num: "04",
    title: "Lab Doğrulama",
    metric: "%0.24 Asit",
    detail:
      "Oleik asit, peroksit, K232/K270 değerleri her parti için QR raporuyla yayımlanır.",
    icon: FlaskConical,
  },
  {
    num: "05",
    title: "Koyu Ambalaj",
    metric: "UV Korumalı",
    detail:
      "Azot korumalı krom tanktan sipariş üzerine koyu cam veya gıda tenekesine doldurulur.",
    icon: ShieldCheck,
  },
];

const ACIDITY_TIERS = [
  {
    label: "ATA Akhisar Erken Hasat",
    range: "%0.24",
    width: "14%",
    color: "bg-emerald-700",
    badge: "Yüksek Polifenol • Çiğ Tüketim",
    desc: "415 mg/kg polifenol, belirgin meyvemsilik ve taze biberimsi yakıcılık.",
  },
  {
    label: "Natürel Sızma (Yasal Sınır)",
    range: "≤ %0.80",
    width: "36%",
    color: "bg-olive",
    badge: "En Üst Kalite Sınıfı",
    desc: "Sadece mekanik yöntemlerle elde edilen, duyusal kusur barındırmayan saf yağ.",
  },
  {
    label: "Natürel Birinci",
    range: "%0.80 – %2.00",
    width: "68%",
    color: "bg-amber-600",
    badge: "Orta Kalite",
    desc: "Daha geç hasat veya beklemiş zeytinlerden elde edilen, aroması zayıflamış yağ.",
  },
  {
    label: "Rafine / Riviera",
    range: "> %2.00 (Rafinasyon)",
    width: "100%",
    color: "bg-stone-500",
    badge: "Isıl & Kimyasal İşlem Görmüş",
    desc: "Yüksek asitli yağın yüksek ısıda rafine edilip az miktarda sızma ile harmanlanmış halidir.",
  },
];

const MYTHS_VS_FACTS = [
  {
    myth: "“Gerçek zeytinyağı buzdolabında donar, donmayan sahtedir.”",
    fact: "Donma testi bilimsel değildir! Farklı bitkisel yağlar da soğukta donabilir. Gerçek saflık yalnızca akredite laboratuvar analizi (sterol, yağ asidi profili, UV) ve uzman tadımla anlaşılır.",
  },
  {
    myth: "“Boğazı yakan zeytinyağının asidi yüksektir.”",
    fact: "Tam tersi! Boğazdaki taze biberimsi yakıcılık asitlikten değil, sağlıklı doğal antioksidan polifenollerden (oleokantal) kaynaklanır; tazelik ve yüksek kalite işaretidir.",
  },
  {
    myth: "“Zeytinyağı ne kadar koyu yeşilse o kadar kalitelidir.”",
    fact: "Renk hasat zamanına ve zeytin çeşidine (klorofil/karotenoid) göre değişir. Profesyonel tadımcılar renkten etkilenmemek için koyu mavi tadım bardakları kullanır.",
  },
  {
    myth: "“Natürel sızma zeytinyağı yemeklerde ısıtılmaz, hemen yanar.”",
    fact: "Kaliteli, düşük asitli natürel sızma zeytinyağının dumanlanma noktası 190–210°C'dir ve yüksek antioksidanları sayesinde birçok tohum yağına göre ısıya daha dayanıklıdır.",
  },
];

export function OliveOilEducationHub() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [playback, setPlayback] = useState({ chapterIdx: 0, progress: 0 });
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeStageIdx, setActiveStageIdx] = useState(2);

  const chapterIdx = playback.chapterIdx;
  const progress = playback.progress;
  const chapter = DOCUMENTARY_CHAPTERS[chapterIdx];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setPlayback((prev) => {
        if (prev.progress >= 100) {
          return {
            chapterIdx: (prev.chapterIdx + 1) % DOCUMENTARY_CHAPTERS.length,
            progress: 0,
          };
        }
        return {
          chapterIdx: prev.chapterIdx,
          progress: prev.progress + 2,
        };
      });
    }, 160);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const selectChapter = (idx: number) => {
    const safeIdx =
      ((idx % DOCUMENTARY_CHAPTERS.length) + DOCUMENTARY_CHAPTERS.length) %
      DOCUMENTARY_CHAPTERS.length;
    setPlayback({ chapterIdx: safeIdx, progress: 0 });
  };

  return (
    <div className="space-y-16 sm:space-y-24 py-14 sm:py-20">
      {/* ================================================================= */}
      {/* 1. INTERACTIVE DOCUMENTARY VIDEO & VISUAL STORYBOARD              */}
      {/* ================================================================= */}
      <section
        id="video-rehber"
        className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              <Play className="w-3.5 h-3.5 fill-gold" />
              Görsel & Video Belgesel Anlatım
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold text-anthracite mt-1.5 leading-tight">
              Manisa Akhisar&apos;da Dalından Şişeye 22°C Yolculuk
            </h2>
            <p className="text-sm sm:text-base text-muted mt-2">
              4 bölümlük etkileşimli hasat belgeselini oynatarak gerçek soğuk sıkım
              natürel sızma zeytinyağının her aşamasını teknik verileriyle izleyin.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sage-soft border border-olive/20 text-xs font-semibold text-olive self-start md:self-auto">
            <MapPin className="w-3.5 h-3.5 text-gold" />
            <span>Üretim Tesisi: Akhisar, Manisa</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Interactive Cinematic Player */}
          <div className="lg:col-span-8 bg-[#181c17] rounded-3xl overflow-hidden border border-stone-border shadow-lg flex flex-col">
            <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-black">
              <SmartImage
                key={chapter.id}
                src={chapter.image}
                alt={chapter.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 66vw"
                className={`object-cover transition-transform duration-[8000ms] ease-linear ${
                  isPlaying ? "scale-110" : "scale-100"
                }`}
              />
              {/* Dark cinematic vignette */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/35" />

              {/* Top HUD */}
              <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-ivory text-xs font-semibold">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isPlaying ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                    }`}
                  />
                  <span>
                    BÖLÜM {chapter.step} / 04 • {chapter.subtitle}
                  </span>
                </span>
                <span className="px-3 py-1 rounded-full bg-gold/90 text-white text-[11px] font-bold tracking-wider">
                  HD HASAT BELGESELİ
                </span>
              </div>

              {/* Bottom Caption & Telemetry Overlay */}
              <div className="absolute bottom-4 left-4 right-4 space-y-3">
                <div className="max-w-2xl">
                  <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-white leading-tight">
                    {chapter.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-ivory/90 mt-1.5 leading-relaxed">
                    {chapter.narration}
                  </p>
                </div>

                {/* Telemetry Pills */}
                <div className="flex flex-wrap gap-2">
                  {chapter.telemetry.map((t) => (
                    <span
                      key={t.label}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/12 backdrop-blur-md border border-white/15 text-[11px] text-ivory"
                    >
                      <span className="text-gold-light font-medium">{t.label}:</span>
                      <strong className="font-bold">{t.value}</strong>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Player Controls & Timeline Scrubber */}
            <div className="p-4 bg-[#1c211b] text-ivory space-y-3">
              {/* Chapter Progress Bars */}
              <div className="grid grid-cols-4 gap-2">
                {DOCUMENTARY_CHAPTERS.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => selectChapter(idx)}
                    className="group text-left space-y-1 cursor-pointer"
                    aria-label={`Bölüm ${ch.step}: ${ch.title}`}
                  >
                    <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full bg-gold transition-all duration-150 rounded-full"
                        style={{
                          width:
                            idx < chapterIdx
                              ? "100%"
                              : idx === chapterIdx
                              ? `${progress}%`
                              : "0%",
                        }}
                      />
                    </div>
                    <span
                      className={`text-[10px] block truncate ${
                        idx === chapterIdx
                          ? "text-gold-light font-bold"
                          : "text-ivory/60 group-hover:text-ivory"
                      }`}
                    >
                      {ch.step}. {ch.title.split(" ")[0]} {ch.title.split(" ")[1]}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => selectChapter(chapterIdx - 1)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-ivory text-xs font-medium cursor-pointer"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                    <span>Önceki</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold text-white text-xs font-semibold hover:bg-[#a3782f] cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Duraklat</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Oynat</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectChapter(chapterIdx + 1)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-ivory text-xs font-medium cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Sonraki</span>
                  </button>
                </div>

                <span className="text-[11px] font-mono text-ivory/70">
                  Bölüm {chapter.step}/04 • {chapter.timecode} / 00:32
                </span>
              </div>
            </div>
          </div>

          {/* Right Chapter Selector & Quick Key Facts */}
          <div className="lg:col-span-4 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              {DOCUMENTARY_CHAPTERS.map((ch, idx) => {
                const active = idx === chapterIdx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => selectChapter(idx)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center gap-3 cursor-pointer ${
                      active
                        ? "bg-olive text-ivory border-olive shadow-sm"
                        : "bg-white text-anthracite border-stone-border/80 hover:border-olive/50"
                    }`}
                  >
                    <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-white/15">
                      <SmartImage
                        src={ch.image}
                        alt={ch.imageAlt}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider block ${
                          active ? "text-gold-light" : "text-gold"
                        }`}
                      >
                        Bölüm {ch.step} • {ch.timecode}
                      </span>
                      <div className="text-xs sm:text-sm font-bold line-clamp-1 mt-0.5">
                        {ch.title}
                      </div>
                      <div
                        className={`text-[11px] line-clamp-1 mt-0.5 ${
                          active ? "text-ivory/80" : "text-muted"
                        }`}
                      >
                        {ch.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-4 rounded-2xl bg-sage-soft/75 border border-olive/20 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-olive">
                <QrCode className="w-4 h-4 text-gold" />
                <span>Şişedeki QR Kodu Kendiniz Doğrulayın</span>
              </div>
              <p className="text-xs text-anthracite/80 leading-relaxed">
                Her hasat partisinin sıkım sıcaklığı, bahçe koordinatları ve
                akredite PDF analiz raporu herkese açıktır.
              </p>
              <Link
                href="/parti/ATA-2026-E01"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-olive hover:text-gold underline underline-offset-2"
              >
                <span>Örnek Parti Karnesini İncele (ATA-2026-E01)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. INFOGRAPHIC 1: 5-STEP COLD-PRESS FLOW DIAGRAM                  */}
      {/* ================================================================= */}
      <section className="bg-cream/65 border-y border-stone-border/70 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              İnfografik 01 • Üretim Standartları
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold text-anthracite">
              5 Adımda Orijinal Soğuk Sıkım Akışı
            </h2>
            <p className="text-sm text-muted">
              Aşamaların üzerine tıklayarak orijinal natürel sızma zeytinyağının
              kalitesini belirleyen kritik eşikleri inceleyin.
            </p>
          </div>

          <div className="relative">
            {/* Connecting Line (Desktop) */}
            <div className="hidden lg:block absolute top-11 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-gold/40 via-olive/50 to-gold/40" />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 relative z-10">
              {PROCESS_STAGES.map((stage, idx) => {
                const active = idx === activeStageIdx;
                const Icon = stage.icon;
                return (
                  <button
                    key={stage.num}
                    type="button"
                    onClick={() => setActiveStageIdx(idx)}
                    className={`text-left p-5 rounded-3xl border-2 transition-all flex flex-col gap-3 cursor-pointer ${
                      active
                        ? "bg-olive text-ivory border-olive shadow-md -translate-y-0.5"
                        : "bg-white text-anthracite border-stone-border/80 hover:border-olive/45"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                          active
                            ? "bg-ivory/15 text-gold-light"
                            : "bg-sage-soft text-olive"
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span
                        className={`font-editorial text-2xl font-bold ${
                          active ? "text-gold-light" : "text-gold/70"
                        }`}
                      >
                        {stage.num}
                      </span>
                    </div>

                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold mb-1.5 ${
                          active
                            ? "bg-gold text-white"
                            : "bg-cream text-olive"
                        }`}
                      >
                        {stage.metric}
                      </span>
                      <h3 className="font-sans text-base font-bold">
                        {stage.title}
                      </h3>
                      <p
                        className={`text-xs mt-1 leading-relaxed ${
                          active ? "text-ivory/85" : "text-muted"
                        }`}
                      >
                        {stage.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. INFOGRAPHIC 2: ACIDITY SCALE + MYTHS VS SCIENTIFIC FACTS       */}
      {/* ================================================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Acidity Spectrum Infographic */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 border border-stone-border/80 shadow-xs space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                <Droplets className="w-3.5 h-3.5" />
                İnfografik 02 • Asitlik & Kalite Skalası
              </span>
              <h2 className="font-editorial text-3xl font-semibold text-anthracite mt-1">
                Serbest Yağ Asitliği Ne Anlama Gelir?
              </h2>
              <p className="text-xs sm:text-sm text-muted mt-1.5 leading-relaxed">
                Asitlik oranı tat olarak ekşilik değil, zeytin meyvesinin hasat
                ve sıkım sırasında ne kadar az yıprandığının kimyasal ölçüsüdür.
                Oran düştükçe kalite ve dayanıklılık yükselir.
              </p>
            </div>

            <div className="space-y-4">
              {ACIDITY_TIERS.map((tier) => (
                <div
                  key={tier.label}
                  className="p-4 rounded-2xl bg-ivory border border-stone-border/70 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-anthracite">
                      {tier.label}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-stone-border text-xs font-bold text-olive">
                      {tier.range}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-cream overflow-hidden">
                    <div
                      className={`h-full rounded-full ${tier.color}`}
                      style={{ width: tier.width }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-gold">{tier.badge}</span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{tier.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Myths vs Scientific Facts */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 border border-stone-border/80 shadow-xs space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                <Sparkles className="w-3.5 h-3.5" />
                İnfografik 03 • Tüketici Okuryazarlığı
              </span>
              <h2 className="font-editorial text-3xl font-semibold text-anthracite mt-1">
                Doğru Bilinen 4 Yanlış & Bilimsel Gerçek
              </h2>
              <p className="text-xs sm:text-sm text-muted mt-1.5 leading-relaxed">
                Evde yapılan yanıltıcı testler yerine akredite laboratuvar
                değerleri ve duyusal tadım kriterleriyle gerçek zeytinyağını tanıyın.
              </p>
            </div>

            <div className="space-y-3.5">
              {MYTHS_VS_FACTS.map((item) => (
                <div
                  key={item.myth}
                  className="p-4 rounded-2xl bg-ivory border border-stone-border/70 space-y-2"
                >
                  <div className="flex items-start gap-2 text-xs sm:text-sm font-bold text-red-800">
                    <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>Yanlış: {item.myth}</span>
                  </div>
                  <div className="flex items-start gap-2 text-xs text-anthracite/85 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-olive">Gerçek:</strong> {item.fact}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 4. INFOGRAPHIC 4: STORAGE 3 ENEMIES & KITCHEN PAIRING GUIDE       */}
        {/* ================================================================= */}
        <div className="bg-gradient-to-br from-olive via-[#283627] to-[#1d261c] text-ivory rounded-3xl p-7 sm:p-10 shadow-md space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-light">
                İnfografik 04 • Saklama & Kullanım Rehberi
              </span>
              <h2 className="font-editorial text-3xl sm:text-4xl font-semibold mt-1">
                Zeytinyağının 3 Büyük Düşmanı & Doğru Koruma
              </h2>
            </div>
            {!isAdmin && (
              <Link
                href="/okuryazarlik-testi"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gold text-white text-xs sm:text-sm font-semibold hover:bg-[#a3782f] self-start md:self-auto"
              >
                <Award className="w-4 h-4" />
                <span>5 Soruluk Bilgi Testini Çöz & Rozet Kazan</span>
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: Sun,
                title: "1. Güneş Işığı (UV)",
                danger: "Klorofili parçalayarak foto-oksidasyonu başlatır.",
                rule: "Daima koyu zümrüt cam şişe veya ışık geçirmez tenekede, kapalı dolapta saklayın.",
              },
              {
                icon: Flame,
                title: "2. Yüksek Isı (> 22°C)",
                danger: "Ocak yanında bekleyen şişede aromalar ve polifenoller hızla bozulur.",
                rule: "İdeal saklama sıcaklığı 14–18°C arası serin ve kuru ortamdır; ocaktan uzak tutun.",
              },
              {
                icon: Wind,
                title: "3. Oksijen Teması",
                danger: "Açık kalan kapak peroksit artışına ve bayatlamaya yol açar.",
                rule: "Her kullanımdan sonra kapağı sıkıca kapatın; büyük tenekeyi küçük koyu şişelere bölün.",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="p-5 rounded-2xl bg-white/10 border border-white/15 space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-gold/25 text-gold-light flex items-center justify-center">
                  <card.icon className="w-5 h-5" />
                </div>
                <h3 className="font-sans text-base font-bold text-white">
                  {card.title}
                </h3>
                <p className="text-xs text-ivory/75">
                  <strong className="text-amber-200">Risk:</strong> {card.danger}
                </p>
                <p className="text-xs text-ivory/90 leading-relaxed">
                  <strong className="text-gold-light">Doğru Uygulama:</strong>{" "}
                  {card.rule}
                </p>
              </div>
            ))}
          </div>

          {/* Interactive Tools Quick Strip */}
          <div className="pt-4 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <Link
              href="/tadik-danismani"
              prefetch={false}
              className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-white/10 hover:bg-white/18 transition-colors"
            >
              <span className="inline-flex items-center gap-2 font-semibold">
                <BookOpen className="w-4 h-4 text-gold-light" />
                EVREN AI Etiket & Hasat Danışmanı
              </span>
              <ArrowRight className="w-4 h-4 text-gold-light shrink-0" />
            </Link>
            <Link
              href="/parti"
              className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-white/10 hover:bg-white/18 transition-colors"
            >
              <span className="inline-flex items-center gap-2 font-semibold">
                <QrCode className="w-4 h-4 text-gold-light" />
                QR Parti & PDF Laboratuvar Raporları
              </span>
              <ArrowRight className="w-4 h-4 text-gold-light shrink-0" />
            </Link>
            <Link
              href="/urunler"
              className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-gold/25 hover:bg-gold/35 border border-gold/40 transition-colors"
            >
              <span className="inline-flex items-center gap-2 font-semibold text-gold-light">
                <Sparkles className="w-4 h-4" />
                2026 Akhisar Koleksiyonunu İncele
              </span>
              <ArrowRight className="w-4 h-4 text-gold-light shrink-0" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
