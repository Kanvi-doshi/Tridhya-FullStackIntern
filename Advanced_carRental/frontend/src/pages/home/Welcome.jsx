import { useState } from "react";
import { Link } from "react-router-dom";
import HERO_IMAGE from "../../public/porsche.png";

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
const gradient = "bg-gradient-to-r from-[#0847a8] to-[#159bdc] ";

const sky = {
  background: [
    "radial-gradient(1px 1px at 20px 30px, #fff, transparent) 0 0 / 130px 130px",
    "radial-gradient(1px 1px at 70px 90px, #bfe3ff, transparent) 0 0 / 190px 170px",
    "radial-gradient(1.5px 1.5px at 40px 60px, #fff, transparent) 0 0 / 270px 230px",
    "linear-gradient(to top right, #020b3d 0%, #0847a8 28%, #159bdc 45%, #0757b5 58%, #02104a 74%, #01052b 100%)",
  ].join(", "),
};

const info = {
  about: {
    title: "About us",
    items: [
      ["Book online", "Pick your car and dates."],
      ["Get confirmed", "Our staff verify your payment."],
      ["Drive", "Collect the car and go."],
    ],
  },
  cars: {
    title: "Cars",
    items: [
      ["Search", "Find cars by brand or model."],
      ["Filter", "Narrow by price and availability."],
      ["Compare", "Check daily rates and details."],
    ],
  },
};

const Welcome = () => {
  const [tab, setTab] = useState("home");

  return (
    <div
      className="min-h-screen text-white" style={sky}
    >
      <div className="relative flex flex-col overflow-hidden lg:block lg:min-h-screen">
        <nav className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-12">
          <button
            onClick={() => setTab("home")}
            className={` mt-8 text-4xl font-black italic tracking-wide ${focus}`}
          >
            DRIVE EASY
          </button>
          <div className="flex items-center gap-6 font-semibold">
            {Object.entries(info).map(([id, { title }]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                aria-pressed={tab === id}
                className={`border-b-2 py-1 ${tab === id ? "border-pink-400 text-pink-300" : "border-transparent hover:text-pink-300"} ${focus}`}
              >
                {title}
              </button>
            ))}
            <Link
              to="/register"
              className={`${gradient} rounded-full px-7 py-2.5 hover:brightness-110 ${focus}`}
            >
              Sign up
            </Link>
          </div>
        </nav>

        <div className="relative z-10 px-6 py-12 ml-6 sm:px-12 lg:w-1/2 lg:py-15">
          {tab === "home" ? (
            <>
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
            </>
          ) : (
            <>
              <h1 className="text-3xl font-black italic sm:text-5xl">
                {info[tab].title}
              </h1>
              <ul className="mt-8 space-y-4 ">
                {info[tab].items.map(([title, text]) => (
                  <li key={title} className="border-l-4 border-[#e0125f] pl-4">
                    <h3 className=" text-xl font-bold">{title}</h3>
                    <p className="text-lg text-indigo-200">{text}</p>
                  </li>
                ))}
              </ul>
            </>
          )}

          <Link
            to="/register"
            className={`${gradient} mt-8 inline-block -skew-x-12 px-8 py-3 font-bold hover:brightness-110 ${focus}`}
          >
            <span className="inline-block skew-x-12">Book now</span>
          </Link>
          <p className="mt-6 text-sm text-indigo-200">
            Already have an account?{" "}
            <Link to="/login" className={`font-bold underline ${focus}`}>
              Log in
            </Link>
          </p>
        </div>

        <div className="relative lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[68%] lg:[clip-path:polygon(28%_0,100%_0,100%_100%,0_100%)]">
          <img
            src={HERO_IMAGE}
            alt="Sports car available to rent"
            onError={() => setHasPhoto(false)}
            className="h-full w-full object-cover object-center-bottom"
          />
        </div>
      </div>
    </div>
  );
};

export default Welcome;
