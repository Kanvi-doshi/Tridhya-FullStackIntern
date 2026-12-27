import { Link } from "react-router-dom";
import { CalendarClock, Headset } from "lucide-react";
import { CarLogo, CarArt } from "./carArt";
const panel = {
  background:
    "linear-gradient(to top right, #0a2f7a 0%, #0b54b8 30%, #1c9be0 58%, #0d66c2 75%, #0a3d8f 100%)",
};

const features = [
  [CalendarClock, "Flexible Rentals", "Daily, weekly, or monthly bookings"],
  [CarLogo, "Verified Vehicles", "Inspected cars ready for the road"],
  [Headset, "24/7 Support", "Roadside assistance whenever you need it"],
];

const AuthLayout = ({
  title,
  subtitle = "Get started in minutes.",
  children,
}) => (
  <div className="flex min-h-screen items-center justify-center px-4 py-10 bg-slate-100">
    <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl shadow-2xl md:grid-cols-2">
      {/* Left: frosted blue panel, hidden on phones */}
      <aside className="hidden flex-col p-9 text-white md:flex" style={panel}>
        <Link to="/" className="flex items-center gap-3 text-3xl">
          <CarLogo className="h-7 w-11" />
          <span>
            <b>Drive</b>Easy
          </span>
        </Link>
        <p className="mt-10 text-xs font-semibold tracking-widest text-sky-200">
          DRIVEEASY ADVANTAGE
        </p>
        <h2 className="mt-3 text-2xl font-bold">Drive on your own terms.</h2>
        <p className="mt-3 text-sky-100">
          Rent, drive, and explore with seamless car bookings and zero hidden
          fees.
        </p>

        <ul className="mt-8 space-y-5">
          {features.map(([Icon, heading, text]) => (
            <li key={heading} className="flex items-center gap-4">
              <Icon className="h-7 w-7 shrink-0 text-sky-200" />
              <div>
                <p className="font-semibold">{heading}</p>
                <p className="text-sm text-sky-100">{text}</p>
              </div>
            </li>
          ))}
        </ul>

        {/* Outline car */}
        <CarArt className="mx-auto w-72 max-w-full" />
        <p className="mt-3 text-center text-xs text-sky-100">
          Trusted by 50,000+ drivers
        </p>
      </aside>

      {/* Right: the form */}
      <main className="bg-[#f3f7ff] p-6 sm:p-9">
        <Link
          to="/"
          className="mb-6 flex items-center gap-2 text-2xl text-slate-900 md:hidden"
        >
          <CarLogo className="h-7 w-11" />
          <span>
            <b>Drive</b>Easy
          </span>
        </Link>
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-black">{subtitle}</p>
        {children}
      </main>
    </div>
  </div>
);

export default AuthLayout;
