import bcrypt from "bcrypt";
import { AppDataSource } from "./lib/config/db.js";
import { Role } from "./lib/entities/Role.js";
import { User } from "./lib/entities/User.js";
import { Car, CarStatus } from "./lib/entities/Car.js";
import { Rental, RentalStatus } from "./lib/entities/Rental.js";
import { Payment, PaymentMethod, PaymentStatus, } from "./lib/entities/Payments.js";
function hashPassword(plain) {
    return bcrypt.hashSync(plain, 10);
}
function at(arr, i) {
    const item = arr[i];
    if (item === undefined)
        throw new Error(`Seed: no item at index ${i}`);
    return item;
}
function daysBetween(start, end) {
    const ms = new Date(end).getTime() - new Date(start).getTime();
    return Math.max(1, Math.round(ms / 86_400_000) + 1); // inclusive
}
async function seed() {
    await AppDataSource.initialize();
    // Pass --reset to wipe everything first
    if (process.argv.includes("--reset")) {
        await AppDataSource.query(`TRUNCATE payments, rentals, cars, users, roles RESTART IDENTITY CASCADE`);
        console.log("Tables truncated");
    }
    await AppDataSource.transaction(async (em) => {
        if ((await em.count(Role)) > 0) {
            console.log("Data already exists. Run with --reset to reseed.");
            return;
        }
        // ---------- Roles ----------
        const roles = await em.save(Role, ["customer", "staff", "admin"].map((role_name) => em.create(Role, { role_name })));
        const userRole = at(roles, 0);
        const staffRole = at(roles, 1);
        const adminRole = at(roles, 2);
        // ---------- Users ----------
        const users = await em.save(User, [
            ["Aarav", "Sharma", "admin@gmail.com", "9800000001", adminRole],
            ["Neha", "Kulkarni", "staff@gmail.com", "9800000006", staffRole],
            ["Priya", "Patel", "priya@gmail.com", "9800000002", userRole],
            ["Rohan", "Mehta", "rohan@gmail.com", "9800000003", userRole],
            ["Sneha", "Iyer", "sneha@gmail.com", "9800000004", userRole],
            ["Vikram", "Singh", "vikram@gmail.com", "9800000005", userRole],
        ].map(([first_name, last_name, email, phone, role]) => em.create(User, {
            first_name: first_name,
            last_name: last_name,
            email: email,
            phone: phone,
            password: hashPassword("Password@123"),
            role: role,
        })));
        const priya = at(users, 2);
        const rohan = at(users, 3);
        const sneha = at(users, 4);
        const vikram = at(users, 5);
        // ---------- Cars ----------
        const cars = await em.save(Car, [
            {
                brand: "Toyota",
                model: "Innova Crysta",
                year: 2022,
                registration_number: "MH01AB1001",
                daily_rate: "3500.00",
                status: CarStatus.AVAILABLE,
                specifications: {
                    fuel: "Diesel",
                    transmission: "Manual",
                    seats: 7,
                    ac: true,
                    features: ["GPS", "Bluetooth"],
                },
            },
            {
                brand: "Maruti Suzuki",
                model: "Swift",
                year: 2023,
                registration_number: "MH02CD2002",
                daily_rate: "1500.00",
                status: CarStatus.AVAILABLE,
                specifications: {
                    fuel: "Petrol",
                    transmission: "Manual",
                    seats: 5,
                    ac: true,
                    features: ["Bluetooth"],
                },
            },
            {
                brand: "Hyundai",
                model: "Creta",
                year: 2023,
                registration_number: "MH03EF3003",
                daily_rate: "2800.00",
                status: CarStatus.RENTED,
                specifications: {
                    fuel: "Petrol",
                    transmission: "Automatic",
                    seats: 5,
                    ac: true,
                    features: ["Sunroof", "GPS", "Reverse Camera"],
                },
            },
            {
                brand: "Tata",
                model: "Nexon EV",
                year: 2024,
                registration_number: "MH04GH4004",
                daily_rate: "3000.00",
                status: CarStatus.AVAILABLE,
                specifications: {
                    fuel: "Electric",
                    transmission: "Automatic",
                    seats: 5,
                    ac: true,
                    range_km: 312,
                    features: ["Fast Charging"],
                },
            },
            {
                brand: "Honda",
                model: "City",
                year: 2021,
                registration_number: "MH05IJ5005",
                daily_rate: "2200.00",
                status: CarStatus.MAINTENANCE,
                specifications: {
                    fuel: "Petrol",
                    transmission: "CVT",
                    seats: 5,
                    ac: true,
                    features: ["Cruise Control"],
                },
            },
            {
                brand: "Mahindra",
                model: "Thar",
                year: 2022,
                registration_number: "MH06KL6006",
                daily_rate: "4000.00",
                status: CarStatus.AVAILABLE,
                specifications: {
                    fuel: "Diesel",
                    transmission: "Manual",
                    seats: 4,
                    ac: true,
                    drive: "4x4",
                    features: ["Convertible Top"],
                },
            },
        ].map((c) => em.create(Car, c)));
        const innova = at(cars, 0);
        const swift = at(cars, 1);
        const creta = at(cars, 2);
        const nexon = at(cars, 3);
        const thar = at(cars, 5);
        // ---------- Rentals (no overlapping dates per car) ----------
        const rentalData = [
            {
                user: priya,
                car: innova,
                start: "2026-08-01",
                end: "2026-08-05",
                status: RentalStatus.COMPLETED,
                method: PaymentMethod.CARD,
                pay: PaymentStatus.COMPLETED,
            },
            {
                user: rohan,
                car: swift,
                start: "2026-08-10",
                end: "2026-08-12",
                status: RentalStatus.COMPLETED,
                method: PaymentMethod.UPI,
                pay: PaymentStatus.COMPLETED,
            },
            {
                user: sneha,
                car: nexon,
                start: "2026-09-03",
                end: "2026-09-07",
                status: RentalStatus.COMPLETED,
                method: PaymentMethod.UPI,
                pay: PaymentStatus.COMPLETED,
            },
            {
                user: vikram,
                car: thar,
                start: "2026-09-15",
                end: "2026-09-18",
                status: RentalStatus.COMPLETED,
                method: PaymentMethod.CASH,
                pay: PaymentStatus.COMPLETED,
            },
            {
                user: priya,
                car: swift,
                start: "2026-10-05",
                end: "2026-10-08",
                status: RentalStatus.COMPLETED,
                method: PaymentMethod.CARD,
                pay: PaymentStatus.COMPLETED,
            },
            {
                user: rohan,
                car: innova,
                start: "2026-10-20",
                end: "2026-10-24",
                status: RentalStatus.COMPLETED,
                method: PaymentMethod.CARD,
                pay: PaymentStatus.COMPLETED,
            },
            {
                user: sneha,
                car: creta,
                start: "2026-11-18",
                end: "2026-11-25",
                status: RentalStatus.ACTIVE,
                method: PaymentMethod.UPI,
                pay: PaymentStatus.COMPLETED,
            },
            {
                user: vikram,
                car: nexon,
                start: "2026-12-01",
                end: "2026-12-04",
                status: RentalStatus.CONFIRMED,
                method: PaymentMethod.CARD,
                pay: PaymentStatus.PENDING,
            },
            {
                user: priya,
                car: thar,
                start: "2026-12-10",
                end: "2026-12-12",
                status: RentalStatus.PENDING,
                method: PaymentMethod.UPI,
                pay: PaymentStatus.PENDING,
            },
            {
                user: rohan,
                car: swift,
                start: "2026-09-01",
                end: "2026-09-03",
                status: RentalStatus.CANCELLED,
                method: PaymentMethod.CARD,
                pay: PaymentStatus.FAILED,
            },
        ];
        for (const r of rentalData) {
            const total = (daysBetween(r.start, r.end) * Number(r.car.daily_rate)).toFixed(2);
            const rental = await em.save(Rental, em.create(Rental, {
                user: r.user,
                car: r.car,
                start_date: r.start,
                end_date: r.end,
                total_amount: total,
                status: r.status,
            }));
            await em.save(Payment, em.create(Payment, {
                rental,
                amount: total,
                payment_method: r.method,
                payment_status: r.pay,
                paid_at: r.pay === PaymentStatus.COMPLETED ? new Date(r.start) : null,
            }));
        }
        // ---------- Soft-delete demo ----------
        const ghost = await em.save(User, em.create(User, {
            first_name: "Deleted",
            last_name: "User",
            email: "deleted@gmail.com",
            phone: "9800000099",
            password: hashPassword("Password@123"),
            role: userRole,
        }));
        await em.softRemove(ghost);
        console.log(`Seeded: 3 roles, ${users.length + 1} users (1 soft-deleted), ${cars.length} cars, ${rentalData.length} rentals, ${rentalData.length} payments`);
    });
    await AppDataSource.destroy();
}
seed().catch(async (err) => {
    console.error("Seeding failed:", err);
    if (AppDataSource.isInitialized)
        await AppDataSource.destroy();
    process.exit(1);
});
