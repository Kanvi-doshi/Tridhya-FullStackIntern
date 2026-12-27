import { Link } from "react-router-dom";
import HERO_IMAGE from "../../public/porsche.png";

const steps = [
  ["Pick a car", "Search by brand, price and dates."],
  ["Book it", "Choose card, UPI or cash."],
  ["Get confirmed", "Our staff verify your payment."],
  ["Drive", "Collect the car and go."],
];

const Welcome = () => {
  const focus =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
  const gradient = "bg-gradient-to-r from-[#e0125f]  to-[#8b2cf5]";

  return (
    <div className="page-gradient min-h-screen text-white">
      <div className="relative overflow-hidden lg:min-h-[640px]">
        <nav className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-12">
          <span className="text-xl font-black italic tracking-wide">
            CAR RENTAL
          </span>
          <div className="flex items-center gap-6 font-semibold">
            <a
              href="#how"
              className={`hidden hover:text-pink-300 sm:block ${focus}`}
            >
              How it works
            </a>
            <Link
              to="/register"
              className={`hidden hover:text-pink-300 sm:block ${focus}`}
            >
              Sign up
            </Link>
            <Link
              to="/login"
              className={`${gradient} rounded-full px-7 py-2.5 hover:brightness-110 ${focus}`}
            >
              Log in
            </Link>
          </div>
        </nav>

        <div className="relative z-10 px-6 py-12 sm:px-12 lg:w-1/2 lg:py-20">
          <h1 className="text-5xl font-black italic leading-none sm:text-7xl">
            BEST CAR
            <span className="block bg-gradient-to-r from-[#ff3d7f] to-[#b26bff] bg-clip-text font-light text-transparent">
              FOR RENT
            </span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-indigo-100">
            Choose your dates, pick a car you love and book it online in
            minutes.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              to="/register"
              className={`${gradient} -skew-x-12 px-8 py-3 font-bold hover:brightness-110 ${focus}`}
            >
              <span className="inline-block skew-x-12">Book now</span>
            </Link>
            <a
              href="#how"
              className={`-skew-x-12 border border-white/60 px-8 py-3 font-bold hover:bg-white/10 ${focus}`}
            >
              <span className="inline-block skew-x-12">Read more</span>
            </a>
          </div>
        </div>

        {/* Slanted picture panel: stacked on phones, right side on desktop */}
        <div className="relative  lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[65%] lg:[clip-path:polygon(24%_0,100%_0,100%_100%,0_100%)]">
          <img
            src={HERO_IMAGE}
            alt="Sports car available to rent"
            onError={() => setHasPhoto(false)}
            className="h-full w-full object-contain "
          />
        </div>
      </div>

      <ol
        id="how"
        className="mx-auto grid max-w-5xl gap-8 px-6 py-16 sm:grid-cols-4"
      >
        {steps.map(([title, text], i) => (
          <li key={title} className="border-l-4 border-[#e0125f] pl-4">
            <h2 className="font-bold">
              {i + 1}. {title}
            </h2>
            <p className="mt-1 text-sm text-indigo-200">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
};

export default Welcome;
