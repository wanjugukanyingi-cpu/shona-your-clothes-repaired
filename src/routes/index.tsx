import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import logo from "@/assets/shona-logo.png";

export const Route = createFileRoute("/")({
  component: Splash,
  head: () => ({
    meta: [
      { title: "Shona — Fix your clothes without leaving home" }, { property: "og:title", content: "Shona — Fix your clothes without leaving home" }, { property: "og:description", content: "Shona clothing repair, alterations and local tailor pickups in Nairobi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Shona is a clothing repair marketplace. Pickup, repair, delivery — by trusted local tailors." },
    ],
  }),
});

function Splash() {
  const navigate = useNavigate();
  useEffect(() => {
    const t = setTimeout(() => navigate({ to: "/landing" }), 2400);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <div className="mobile-frame flex flex-col items-center justify-center" style={{ backgroundColor: "#E68A19" }}>
      <div className="flex flex-col items-center gap-6 animate-fade-in">
        <img src={logo} alt="Shona" className="w-56 h-auto select-none" draggable={false} />
      </div>
      <div className="absolute bottom-10 text-white/80 text-sm tracking-wide">Pickup. Repair. Delivery.</div>
    </div>
  );
}
