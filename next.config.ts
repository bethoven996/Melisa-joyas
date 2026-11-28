import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Fotos subidas desde el panel (Supabase Storage)
    remotePatterns: [{ protocol: "https", hostname: "**.supabase.co", pathname: "/storage/v1/object/public/**" }],
  },
};

export default nextConfig;
