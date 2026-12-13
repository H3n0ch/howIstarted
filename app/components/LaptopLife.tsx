import { PlaceCard } from "./PlaceCard";

const places = [
  { name: "Bali", note: "Canggu cafés, fast Wi-Fi, surf before work.", className: "bg-lime-300 text-purple-900 shadow-sm", video: "/places/bali.mp4" },
  { name: "Chiang Mai", note: "Co-working for under $100 a month.", className: "bg-purple-600 text-white shadow-sm", video: "/places/chiang-mai.mp4" },
  { name: "Mexico City", note: "Same time zone as US customers.", className: "bg-purple-900 text-white shadow-sm", video: "/places/mexico-city.mp4" },
  { name: "Your kitchen table", note: "Where almost every story starts.", className: "card-luxe text-purple-900" },
];

/** Where guests work from. The laptop notes on the home page's pin board link here. */
export function LaptopLife() {
  return (
    <section id="laptop-life" className="scroll-mt-20 mx-auto max-w-6xl px-5 py-16">
      <p className="label text-purple-600">Laptop life</p>
      <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">The office is wherever the laptop is</h2>
      <p className="mt-3 max-w-2xl text-purple-900/75">
        A business that runs from a laptop goes where you go. Some guests work from Bali, Thailand or Mexico. Most
        started at home, next to a day job.
      </p>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {places.map((p) => (
          <PlaceCard key={p.name} {...p} />
        ))}
      </ul>
    </section>
  );
}
