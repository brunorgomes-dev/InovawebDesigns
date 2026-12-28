export const whatsappUrl = "https://wa.link/x3pycu";

export function contactClick(placement: string, channel: "whatsapp" | "email" | "phone" = "whatsapp") {
  if (import.meta.env.PROD) return undefined;
  return () => {
    window.dispatchEvent(new CustomEvent("contact_click", { detail: { channel, placement } }));
  };
}
