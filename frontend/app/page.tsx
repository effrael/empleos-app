"use client";
import { useState, useEffect, Suspense } from "react";
import { createSupabaseBrowserClient } from "@/lib/client";
import { useSearchParams } from "next/navigation";
import { LoginComponent } from "@/components/form/login";
import Image from "next/image";

const slides = [
  {
    image:
      "https://portal.andina.pe/EDPfotografia3/Thumbnail/2026/05/05/001277573M.webp", // reemplaza con tus imágenes
    entity: "MEF",
    title: "Técnico en Fiscalización Tributaria",
    description:
      "Gestiona procesos de control y fiscalización en la principal entidad financiera del Perú.",
  },
  {
    image:
      "https://elperuano.pe/fotografia/thumbnail/2022/03/27/000154176M.jpg",
    entity: "MINSA",
    title: "Especialista en Salud Pública",
    description:
      "Contribuye a las políticas de salud y bienestar de millones de peruanos.",
  },
  {
    image: "https://ipe.org.pe/wp-content/uploads/2006/07/trabajo-publico.jpg",
    entity: "MINEDU",
    title: "Coordinador de Innovación Educativa",
    description:
      "Impulsa la transformación digital en instituciones educativas de todo el país.",
  },
];
const IMAGES = [
  "min-eco.webp",
  "mi-trabajo.webp",
  "pcm.webp",
  "sunat-oficial.webp",
];
function LoginPageInner() {
  const supabase = createSupabaseBrowserClient();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") ?? "/dashboard";

  const handleSignIn = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${location.origin}/auth/callback?redirectTo=${redirectTo}`,
        queryParams: {
          access_type: "offline", // para obtener refresh_token
          prompt: "consent", // fuerza la pantalla de consentimiento
        },
      },
    });
  };
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Left panel */}
      <LoginComponent />
      {/* Right panel - white background with image carousel */}
      <div className="hidden lg:flex flex-col bg-primary border-l border-border p-10 relative overflow-hidden">
        <div className="flex flex-col justify-between h-full">
          {/* Badge top */}

          {/* Image slider */}
          <div>
            <div className="relative flex-1 flex items-center justify-center my-4">
              <div className="relative w-full max-w-md mt-4">
                {slides.map((slide, i) => (
                  <div
                    key={i}
                    className={`transition-all duration-700 ${
                      i === current
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 translate-y-4 absolute inset-0"
                    }`}
                  >
                    <div className="flex justify-end">
                      <div className="inline-flex items-center -mb-4 z-20 gap-2 bg-muted rounded-sm px-4 py-1.5 text-sm font-medium text-black">
                        <span className="w-2 h-2 rounded-full bg-green-600 animate-pulse" />
                        +2,400 convocatorias activas
                      </div>
                    </div>
                    {/* Image */}
                    <div className="w-full aspect-[4/3] rounded-lg bg-muted border border-border overflow-hidden shadow-sm">
                      <img
                        src={slide.image}
                        alt={slide.entity}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Card over image bottom */}
                    <div className="mt-4 space-y-1">
                      <p className="text-xs font-semibold text-white/80 uppercase tracking-widest">
                        {slide.entity}
                      </p>
                      <h3 className="text-lg font-bold text-white leading-snug">
                        {slide.title}
                      </h3>
                      <p className="text-sm text-white leading-relaxed">
                        {slide.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex justify-center gap-2">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`rounded-full transition-all duration-300 ${
                    i === current
                      ? "w-6 h-2 bg-white"
                      : "w-2 h-2 bg-white/40 hover:bg-white/50"
                  }`}
                />
              ))}
            </div>
          </div>
          {/* Dots + entities bottom */}
          <div className="space-y-6">
            {/* Dots */}

            {/* Entity logos */}
            <div className="space-y-2 max-w-xl   w-full mx-auto">
              <p className="text-xs text-white uppercase  font-semibold mb-4 text-center">
                Entidades con convocatorias activas
              </p>
              <div className="grid grid-cols-4 items-center gap-2">
                {IMAGES.map((entity) => (
                  <div key={entity} className="flex justify-center w-full">
                    <Image
                      width={300}
                      height={81}
                      src={`/images/${entity}`}
                      alt="Logo entidad"
                      className="bg-white rounded-sm p-1 "
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginPageInner />
    </Suspense>
  );
}
