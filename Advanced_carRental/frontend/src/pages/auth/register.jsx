import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  CalendarDays,
  Eye,
  EyeOff,
  Headset,
  UserPlus,
} from "lucide-react";
import { CarLogo, CarArt } from "../../components/auth/carArt";
import { useAuth } from "../../context/authContext";
import AuthInput from "../../components/auth/authInput";

const benefits = [
  {
    icon: CalendarDays,
    title: "Flexible Rentals",
    detail: "Daily, weekly, or monthly bookings",
  },
  {
    icon: BadgeCheck,
    title: "Verified Vehicles",
    detail: "Inspected cars ready for the road",
  },
  {
    icon: Headset,
    title: "24/7 Support",
    detail: "Roadside assistance whenever you need it",
  },
];

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");
      await register(formData);
      navigate("/dashboard");
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Registration failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-gradient flex min-h-screen items-center justify-center px-4 py-8 sm:px-8">
      <div className="grid w-full max-w-5xl grid-cols-2 overflow-hidden rounded-2xl border border-white/25 bg-white/10 shadow-2xl shadow-black/30 backdrop-blur-sm">
        <section className="relative flex min-h-[560px] flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-500/45 via-blue-700/60 to-cyan-500/35 p-4 text-white sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-300/10 blur-3xl" />

          <div className="relative">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-lg sm:gap-3 sm:text-2xl"
            >
              <CarLogo className="h-6 w-9 shrink-0 sm:h-8 sm:w-12" />
              <span className="font-semibold tracking-tight">
                <strong>Drive</strong>Easy
              </span>
            </Link>

            <p className="mt-8 text-[9px] font-medium uppercase tracking-[0.12em] text-blue-100 sm:mt-10 sm:text-xs sm:tracking-[0.18em]">
              DriveEasy advantage
            </p>
            <h1 className="mt-3 text-xl font-bold leading-tight sm:text-3xl lg:text-4xl">
              Drive on your own terms.
            </h1>
            <p className="mt-3 max-w-sm text-xs leading-5 text-blue-50/90 sm:text-sm sm:leading-6">
              Rent, drive, and explore with seamless car bookings and zero
              hidden fees.
            </p>

            <ul className="mt-6 space-y-4 sm:mt-7 sm:space-y-5">
              {benefits.map(({ icon: Icon, title, detail }) => (
                <li key={title} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center text-blue-100 sm:h-8 sm:w-8">
                    <Icon className="h-5 w-5 sm:h-7 sm:w-7" strokeWidth={1.7} />
                  </span>
                  <span>
                    <span className="block text-xs font-semibold sm:text-sm">
                      {title}
                    </span>
                    <span className="mt-0.5 block text-[10px] leading-4 text-blue-100/90 sm:text-xs">
                      {detail}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mt-5 flex flex-col items-center text-blue-100/90 sm:mt-7">
            <CarArt className="w-full max-w-72" />
            <p className="mt-1 text-center text-[9px] sm:text-xs">
              Trusted by drivers like you
            </p>
          </div>
        </section>

        <section className="bg-[#f7f9ff] px-3 py-7 sm:px-6 sm:py-9 lg:px-9 lg:py-10">
          <h2 className="text-lg font-semibold tracking-tight text-[#101c3b] sm:text-2xl">
            Create an account
          </h2>
          <p className="mt-1 text-xs text-black sm:text-sm">
            Get started in minutes.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-5 space-y-3 sm:mt-6 sm:space-y-4"
          >
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
              <AuthInput
                label="First Name"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                placeholder="John"
              />
              <AuthInput
                label="Last Name"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                placeholder="Doe"
              />
            </div>

            <AuthInput
              label="Email Address"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
            />

            <AuthInput
              label="Phone Number"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="9876543210"
            />

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  required
                  minLength={8}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#1760f5] to-[#1f58ed] px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-700/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? "Creating account..." : "Create Account"}
            </button>

            <p className="pt-1 text-center text-xs text-black">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-blue-700 hover:text-blue-800"
              >
                Login
              </Link>
            </p>
          </form>
        </section>
      </div>
    </main>
  );
};

export default Register;
