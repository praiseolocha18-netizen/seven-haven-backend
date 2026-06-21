/**
 * utils/seeder.js
 * Database seeder — run with: node utils/seeder.js
 * Flags: --import (seed)  |  --destroy (wipe)
 */

require("dotenv").config();
const mongoose = require("mongoose");
const Food = require("../models/Food");
const User = require("../models/User");
const connectDB = require("../config/db");

connectDB();

const sampleFoods = [
  {
    name: "Wagyu Beef Burger",
    description:
      "Premium A5 Wagyu beef patty, truffle mayo, caramelised onions, aged cheddar on a brioche bun.",
    category: "Burgers",
    price: 18.0,
    preparationTime: 20,
    calories: 820,
    tags: ["premium", "beef", "signature"],
    isAvailable: true,
    isFeatured: true,
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format",
  },
  {
    name: "Truffle Pasta al Tartufo",
    description:
      "Fresh pappardelle tossed in black truffle cream, parmesan foam, and crispy pancetta.",
    category: "Pasta",
    price: 22.0,
    preparationTime: 25,
    calories: 680,
    tags: ["truffle", "pasta", "premium"],
    isAvailable: true,
    isFeatured: true,
    image:
      "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=500&auto=format",
  },
  {
    name: "Atlantic Salmon Fillet",
    description:
      "Pan-seared Atlantic salmon with lemon beurre blanc, asparagus tips and wild rice.",
    category: "Seafood",
    price: 26.0,
    preparationTime: 30,
    calories: 520,
    tags: ["seafood", "healthy", "grilled"],
    isAvailable: true,
    isFeatured: true,
    image:
      "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=500&auto=format",
  },
  {
    name: "Margherita Wood-Fired Pizza",
    description:
      "San Marzano tomatoes, buffalo mozzarella, fresh basil on a 72-hour cold-fermented crust.",
    category: "Pizza",
    price: 16.0,
    preparationTime: 20,
    calories: 750,
    tags: ["pizza", "vegetarian", "classic"],
    isAvailable: true,
    isFeatured: false,
    image:
      "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500&auto=format",
  },
  {
    name: "Caesar Salad Supreme",
    description:
      "Crisp romaine, house-made Caesar dressing, anchovies, parmesan shards, focaccia croutons.",
    category: "Salads",
    price: 12.0,
    preparationTime: 10,
    calories: 320,
    tags: ["salad", "healthy", "classic"],
    isAvailable: true,
    isFeatured: false,
    image:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&auto=format",
  },
  {
    name: "BBQ Ribs Platter",
    description:
      "Slow-smoked St Louis ribs, house BBQ glaze, coleslaw, corn on the cob and fries.",
    category: "Grills",
    price: 35.0,
    preparationTime: 45,
    calories: 1200,
    tags: ["bbq", "ribs", "grill", "smoked"],
    isAvailable: true,
    isFeatured: true,
    image:
      "https://images.unsplash.com/photo-1544025162-d76694265947?w=500&auto=format",
  },
  {
    name: "Dragon Roll (8 pcs)",
    description:
      "Tempura shrimp, cucumber, avocado, topped with spicy tuna and tobiko.",
    category: "Sushi",
    price: 19.0,
    preparationTime: 20,
    calories: 410,
    tags: ["sushi", "japanese", "spicy"],
    isAvailable: true,
    isFeatured: false,
    image:
      "https://images.unsplash.com/photo-1553621042-f6e147245754?w=500&auto=format",
  },
  {
    name: "Miso Ramen Bowl",
    description:
      "Rich tonkotsu broth, chashu pork belly, soft-boiled egg, nori, bamboo shoots.",
    category: "Soups",
    price: 17.0,
    preparationTime: 15,
    calories: 590,
    tags: ["ramen", "japanese", "soup"],
    isAvailable: true,
    isFeatured: false,
    image:
      "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500&auto=format",
  },
  {
    name: "Chocolate Lava Cake",
    description:
      "Warm Belgian chocolate fondant with molten centre, vanilla bean ice cream, caramel drizzle.",
    category: "Desserts",
    price: 10.0,
    preparationTime: 15,
    calories: 480,
    tags: ["dessert", "chocolate", "hot"],
    isAvailable: true,
    isFeatured: false,
    image:
      "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500&auto=format",
  },
  {
    name: "Grilled Chicken Tikka",
    description:
      "Tandoor-marinated chicken thighs, mint raita, garlic naan, pickled onions.",
    category: "Chicken",
    price: 15.0,
    preparationTime: 25,
    calories: 560,
    tags: ["chicken", "indian", "spicy", "grilled"],
    isAvailable: true,
    isFeatured: false,
    image:
      "https://images.unsplash.com/photo-1610057099431-d73a1c9d2f2f?w=500&auto=format",
  },
];

const sampleAdmin = {
  name: "Admin User",
  email: "admin@sevenhaven.ng",
  password: "Admin@1234",
  role: "admin",
  phone: "+234 801 000 0001",
};

const importData = async () => {
  try {
    await Food.deleteMany();
    await User.deleteMany({ role: "admin" });

    await Food.insertMany(sampleFoods);
    await User.create(sampleAdmin);

    console.log("\n✅  Sample data seeded successfully!");
    console.log(`\n🔑  Admin credentials:`);
    console.log(`    Email:    ${sampleAdmin.email}`);
    console.log(`    Password: ${sampleAdmin.password}\n`);
    process.exit(0);
  } catch (err) {
    console.error("❌  Seeder error:", err.message);
    process.exit(1);
  }
};

const destroyData = async () => {
  try {
    await Food.deleteMany();
    await User.deleteMany();
    console.log("\n🗑️   All data destroyed.\n");
    process.exit(0);
  } catch (err) {
    console.error("❌  Destroy error:", err.message);
    process.exit(1);
  }
};

if (process.argv[2] === "--destroy") {
  destroyData();
} else {
  importData();
}
