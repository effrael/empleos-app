import { NextRequest, NextResponse } from "next/server";

const ALLOWED_HOST = "www.convocatoriasdetrabajo.com";

export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path");

  if (!path) {
    return new NextResponse("Missing path", { status: 400 });
  }

  // Sanitize: only allow simple relative paths (no protocol, no host, no ..)
  if (/^https?:\/\//i.test(path) || path.includes("..") || path.includes("//")) {
    return new NextResponse("Invalid path", { status: 400 });
  }

  const url = `https://${ALLOWED_HOST}/${path.replace(/^\//, "")}`;

  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });

    if (!res.ok) {
      return new NextResponse("Image not found", { status: 404 });
    }

    const contentType = res.headers.get("content-type") ?? "image/png";
    const buffer = await res.arrayBuffer();

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return new NextResponse("Failed to fetch image", { status: 502 });
  }
}
