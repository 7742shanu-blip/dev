import Image from "next/image";

const BACKERS = [
  { name: "a16z crypto", src: "/backers/a16zcrypto.png", width: 168, height: 32 },
  { name: "Paradigm", src: "/backers/paradigm.png", width: 140, height: 32 },
  { name: "Sequoia", src: "/backers/sequoia.png", width: 180, height: 24 },
  { name: "Pantera", src: "/backers/pantera.png", width: 189, height: 17 },
  { name: "BCAP", src: "/backers/bcap.png", width: 118, height: 32 },
];

export default function Backers() {
  return (
    <div className="border-t border-zinc-200 bg-white py-12 sm:py-16">
      <p className="mb-6 text-center text-sm font-medium text-zinc-500 sm:mb-8">Our Backers</p>

      <div className="mx-auto grid max-w-[1320px] grid-cols-2 justify-center gap-3 px-5 sm:flex sm:flex-wrap sm:gap-4 sm:px-6">
        {BACKERS.map((backer) => (
          <div
            key={backer.name}
            className="flex h-14 items-center justify-center rounded-xl border border-zinc-200 px-4 last:odd:col-span-2 sm:h-16 sm:min-w-45 sm:px-6 sm:last:odd:col-span-1"
          >
            <Image
              src={backer.src}
              alt={backer.name}
              width={backer.width}
              height={backer.height}
              className="h-5 w-auto max-w-full object-contain sm:h-6"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
