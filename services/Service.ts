import axios from "axios";
import { NutritionData, FoodLogEntry, UserPhysicalProfile } from "../types";

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GROQ_HEADERS = {
  "Authorization": `Bearer ${GROQ_API_KEY}`,
  "Content-Type": "application/json",
};

// const OFF_BASE_URL = "https://world.openfoodfacts.org/api/v2";

// ✅ FIXED: ROBUST OpenFoodFacts parser + RELEVANCY CHECK
const adaptOFFToNutritionData = (offData: any, scannedFood: string): NutritionData => {
  const product = offData.product || offData;
  const nutriments = product.nutriments || {};

  const getNutriment = (name: string) => {
    return (
      nutriments[`${name}_100g`] ||
      nutriments[`${name}`] ||
      nutriments[name.replace("_100g", "")] ||
      nutriments[`${name}_per_100g`] ||
      0
    );
  };

  const productName = (
    product.product_name ||
    product.product_name_en ||
    product.product_name_fr ||
    product.generic_name ||
    ""
  ).toLowerCase();
  const scannedLower = scannedFood.toLowerCase();

  const isRelevant =
    productName.includes(scannedLower) ||
    scannedLower.includes(productName.split(" ")[0]) ||
    (productName.includes("tomato") && scannedLower.includes("tomato")) ||
    (productName.includes("chicken") && scannedLower.includes("chicken"));

  return {
    food_name:
      product.product_name ||
      product.product_name_en ||
      product.product_name_fr ||
      product.generic_name ||
      scannedFood,
    calories: Math.round(getNutriment("energy_kcal") || getNutriment("energy-kcal")),
    protein_g: Math.round(getNutriment("proteins")),
    carbs_g: Math.round(getNutriment("carbohydrates")),
    fiber_g: Math.round(getNutriment("fiber")),
    fat_g: Math.round(getNutriment("fat")),
    health_tip: isRelevant ? "✅ OpenFoodFacts (real database)" : "⚠️ Local match",
    estimated_quantity: 100,
    unit: "g",
    // _scannedFood: scannedFood as any, // extra field, UI can ignore
  };
};

// ✅ LOCAL FOODS (Indian + Global - PRIORITY backup)
const FOOD_DATABASE: Record<string, NutritionData> = {
  // VEGETABLES
  potato: {
    food_name: "Potato",
    calories: 77,
    protein_g: 2,
    carbs_g: 17,
    fiber_g: 2.2,
    fat_g: 0.1,
    health_tip: "Boil/steam > fry",
    estimated_quantity: 100,
    unit: "g",
  },
  tomato: {
    food_name: "Tomato",
    calories: 18,
    protein_g: 0.9,
    carbs_g: 3.9,
    fiber_g: 1.2,
    fat_g: 0.2,
    health_tip: "Lycopene source",
    estimated_quantity: 100,
    unit: "g",
  },
  onion: {
    food_name: "Onion",
    calories: 40,
    protein_g: 1.1,
    carbs_g: 9.3,
    fiber_g: 1.7,
    fat_g: 0.1,
    health_tip: "Antioxidants",
    estimated_quantity: 100,
    unit: "g",
  },
  carrot: {
    food_name: "Carrot",
    calories: 41,
    protein_g: 0.9,
    carbs_g: 9.6,
    fiber_g: 2.8,
    fat_g: 0.2,
    health_tip: "Vitamin A",
    estimated_quantity: 100,
    unit: "g",
  },
  beans: {
    food_name: "Green Beans",
    calories: 31,
    protein_g: 1.8,
    carbs_g: 7,
    fiber_g: 3.2,
    fat_g: 0.2,
    health_tip: "High fiber",
    estimated_quantity: 100,
    unit: "g",
  },
  spinach: {
    food_name: "Spinach",
    calories: 23,
    protein_g: 2.9,
    carbs_g: 3.6,
    fiber_g: 2.2,
    fat_g: 0.4,
    health_tip: "Iron + Vit K",
    estimated_quantity: 100,
    unit: "g",
  },
  cauliflower: {
    food_name: "Cauliflower",
    calories: 25,
    protein_g: 1.9,
    carbs_g: 5,
    fiber_g: 2,
    fat_g: 0.3,
    health_tip: "Low carb",
    estimated_quantity: 100,
    unit: "g",
  },
  cabbage: {
    food_name: "Cabbage",
    calories: 25,
    protein_g: 1.3,
    carbs_g: 6,
    fiber_g: 2.5,
    fat_g: 0.1,
    health_tip: "Vitamin C",
    estimated_quantity: 100,
    unit: "g",
  },
  brinjal: {
    food_name: "Eggplant",
    calories: 25,
    protein_g: 1,
    carbs_g: 6,
    fiber_g: 3,
    fat_g: 0.2,
    health_tip: "Low calorie",
    estimated_quantity: 100,
    unit: "g",
  },
  bhindi: {
    food_name: "Okra",
    calories: 33,
    protein_g: 2,
    carbs_g: 7.5,
    fiber_g: 3.2,
    fat_g: 0.2,
    health_tip: "Blood sugar control",
    estimated_quantity: 100,
    unit: "g",
  },
  capsicum: {
    food_name: "Bell Pepper",
    calories: 20,
    protein_g: 0.9,
    carbs_g: 4.6,
    fiber_g: 1.7,
    fat_g: 0.2,
    health_tip: "Vitamin C",
    estimated_quantity: 100,
    unit: "g",
  },

  // PROTEINS + GLOBAL FOODS
  chicken: {
    food_name: "Chicken Breast",
    calories: 165,
    protein_g: 31,
    carbs_g: 0,
    fiber_g: 0,
    fat_g: 3.6,
    health_tip: "Lean protein",
    estimated_quantity: 100,
    unit: "g",
  },
  egg: {
    food_name: "Boiled Egg",
    calories: 155,
    protein_g: 13,
    carbs_g: 1.1,
    fiber_g: 0,
    fat_g: 11,
    health_tip: "Complete protein",
    estimated_quantity: 1,
    unit: "piece",
  },
  paneer: {
    food_name: "Paneer",
    calories: 265,
    protein_g: 18,
    carbs_g: 1.2,
    fiber_g: 0,
    fat_g: 20,
    health_tip: "Calcium rich",
    estimated_quantity: 100,
    unit: "g",
  },
  rice: {
    food_name: "Cooked Rice",
    calories: 130,
    protein_g: 2.7,
    carbs_g: 28,
    fiber_g: 0.4,
    fat_g: 0.3,
    health_tip: "Energy source",
    estimated_quantity: 100,
    unit: "g",
  },
  roti: {
    food_name: "Whole Wheat Roti",
    calories: 300,
    protein_g: 8,
    carbs_g: 60,
    fiber_g: 5,
    fat_g: 2,
    health_tip: "Complex carbs",
    estimated_quantity: 1,
    unit: "piece",
  },
  dal: {
    food_name: "Cooked Dal",
    calories: 120,
    protein_g: 8,
    carbs_g: 20,
    fiber_g: 6,
    fat_g: 1,
    health_tip: "Protein + fiber",
    estimated_quantity: 100,
    unit: "g",
  },
  burger: {
    food_name: "Beef Burger",
    calories: 250,
    protein_g: 15,
    carbs_g: 25,
    fiber_g: 1.5,
    fat_g: 12,
    health_tip: "Moderate portion",
    estimated_quantity: 100,
    unit: "g",
  },
  pizza: {
    food_name: "Cheese Pizza",
    calories: 266,
    protein_g: 11,
    carbs_g: 33,
    fiber_g: 2,
    fat_g: 10,
    health_tip: "Veg toppings better",
    estimated_quantity: 100,
    unit: "g",
  },
  bread: {
    food_name: "White Bread",
    calories: 265,
    protein_g: 9,
    carbs_g: 49,
    fiber_g: 2.7,
    fat_g: 3.2,
    health_tip: "Whole wheat better",
    estimated_quantity: 100,
    unit: "g",
  },
  apple: {
    food_name: "Apple",
    calories: 52,
    protein_g: 0.3,
    carbs_g: 14,
    fiber_g: 2.4,
    fat_g: 0.2,
    health_tip: "With skin",
    estimated_quantity: 100,
    unit: "g",
  },
  banana: {
    food_name: "Banana",
    calories: 89,
    protein_g: 1.1,
    carbs_g: 23,
    fiber_g: 2.6,
    fat_g: 0.3,
    health_tip: "Potassium rich",
    estimated_quantity: 100,
    unit: "g",
  },
};

// Local database search
const findBestFoodMatch = (query: string): NutritionData | null => {
  const cleanQuery = query.toLowerCase().trim();

  if (FOOD_DATABASE[cleanQuery]) {
    console.log("✅ LOCAL EXACT:", cleanQuery);
    return FOOD_DATABASE[cleanQuery];
  }

  for (const [key, data] of Object.entries(FOOD_DATABASE)) {
    if (cleanQuery.includes(key) || key.includes(cleanQuery.split(" ")[0])) {
      console.log("✅ LOCAL PARTIAL:", key, "→", data.food_name);
      return data;
    }
  }
  return null;
};

export const searchFood = async (query: string): Promise<NutritionData> => {
  console.log("🔍 Text search:", query);

  const localMatch = findBestFoodMatch(query);
  if (localMatch) {
    console.log("⚡ LOCAL WIN");
    return { ...localMatch, food_name: `${localMatch.food_name} ` };
  }
}
  console.log("🌐 OpenFoodFacts...");
//   // try {
//     const res = await axios.get(
//       `${OFF_BASE_URL}/search?search_terms=${encodeURIComponent(
//         query
//       )}&json=1&fields=product_name,nutriments&page_size=5`,
//       { timeout: 5000 }
//     );

//     if (res.data.count > 0) {
//       for (const product of res.data.products.slice(0, 3)) {
//         const data = adaptOFFToNutritionData(product, query);
//         if (
//           (data.calories > 0 || data.protein_g > 0) &&
//           (data.food_name.toLowerCase().includes(query.toLowerCase()) ||
//             query.toLowerCase().includes(data.food_name.toLowerCase().split(" ")[0]))
//         ) {
//           console.log("✅ OFF FOUND:", data.food_name, `${data.calories}kcal`);
//           return { ...data, food_name: `${query} (${data.food_name})` };
//         }
//       }
//     }
//   } catch (error) {
//     console.log("OFF failed");
//   }

//   return {
//     food_name: query.charAt(0).toUpperCase() + query.slice(1),
//     calories: 150,
//     protein_g: 10,
//     carbs_g: 25,
//     fiber_g: 2,
//     fat_g: 5,
//     health_tip: "Smart estimate",
//     estimated_quantity: 100,
//     unit: "g",
//   };
// };

// ✅ PERFECT IMAGE SCANNER WITH PORTION ESTIMATION
export const analyzeFoodImage = async (base64Image: string): Promise<NutritionData> => {
  console.log("📸 Scanning with Llama 4 Vision...");

  try {
    const base64Data = base64Image.split(",")[1] || base64Image;

    // STEP 1: detect food name
    const visionDetect = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text:
                  "Identify this food exactly: tomato potato carrot spinach onion beans cauliflower cabbage brinjal bhindi capsicum chicken rice paneer egg oats dal roti milk curd apple banana orange bread pizza pasta burger. ONE WORD ONLY.",
              },
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Data}` } },
            ],
          },
        ],
        temperature: 0.1,
        max_tokens: 15,
      },
      { headers: GROQ_HEADERS }
    );

    const detectedFood: string =
      visionDetect.data.choices[0]?.message?.content?.trim() || "tomato";
    console.log("🎯 Llama 4 Vision detected:", detectedFood);

    // STEP 2: estimate portion from image
    const portionResp = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text:
                  `You see a plate of food. The detected food is: ${detectedFood}.\n` +
                  "Estimate how much of that food is present as a single number in grams or pieces.\n" +
                  "- If it is a whole fruit like orange/banana/apple/tomato etc → answer in grams.\n" +
                  "- If it is an egg or roti → answer in pieces.\n" +
                  'Reply ONLY like \"80 g\" or \"1 piece\" or \"150 g\".',
              },
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Data}` } },
            ],
          },
        ],
        temperature: 0.1,
        max_tokens: 12,
      },
      { headers: GROQ_HEADERS }
    );

    const portionText: string =
      portionResp.data.choices[0]?.message?.content?.trim() || "100 g";
    console.log("📏 Portion estimate:", portionText);

    let estimatedQuantity = 100;
    let unit: "g" | "piece" = "g";
    const lower = portionText.toLowerCase();
    const numMatch = lower.match(/(\d+(\.\d+)?)/);
    if (numMatch) {
      estimatedQuantity = Math.round(parseFloat(numMatch[1]));
      if (lower.includes("piece")) unit = "piece";
    }
    if (estimatedQuantity <= 0 || Number.isNaN(estimatedQuantity)) {
      estimatedQuantity = 100;
      unit = "g";
    }

    // STEP 3: OpenFoodFacts lookup (per 100 g)
    // console.log("🌐 OpenFoodFacts lookup:", detectedFood);
    // const offSearches = [
    //   `${OFF_BASE_URL}/search?search_terms=${encodeURIComponent(
    //     detectedFood
    //   )}&json=1&fields=product_name,nutriments&page_size=5`,
    //   `${OFF_BASE_URL}/search?search_simple=1&json=1&q=${encodeURIComponent(
    //     detectedFood
    //   )}&fields=product_name,nutriments&page_size=5`,
    // ];

    let baseData: NutritionData | null = null;

    // for (const url of offSearches) {
    //   try {
    //     const offResponse = await axios.get(url, { timeout: 5000 });
    //     console.log("OFF count:", offResponse.data.count);

    //     if (offResponse.data.count > 0) {
    //       for (const product of offResponse.data.products.slice(0, 3)) {
    //         const offData = adaptOFFToNutritionData(product, detectedFood);
    //         console.log("OFF nutrition:", offData.calories, offData.protein_g);

    //         const isRelevant =
    //           offData.food_name.toLowerCase().includes(detectedFood.toLowerCase()) ||
    //           detectedFood.toLowerCase().includes(offData.food_name.toLowerCase().split(" ")[0]);

    //         if (
    //           isRelevant &&
    //           (offData.calories > 0 || offData.protein_g > 0 || offData.carbs_g > 0)
    //         ) {
    //           console.log("✅ OPENFOODFACTS HIT:", detectedFood, `${offData.calories}kcal`);
    //           baseData = offData; // per 100 g
    //           break;
    //         }
    //       }
    //     }
    //     if (baseData) break;
    //   } catch (e) {
    //     console.log("OFF search failed");
    //   }
    // }

    // STEP 4: local DB fallback
    if (!baseData) {
      const localMatch = findBestFoodMatch(detectedFood);
      if (localMatch) {
        console.log("✅ LOCAL DATABASE:", detectedFood);
        baseData = localMatch;
      }
    }

    // STEP 5: smart fallback if still nothing
    if (!baseData) {
      console.log("⚠️ Smart fallback for scanned food (no OFF/local match)");
      baseData = {
        food_name: detectedFood,
        calories: 35,
        protein_g: 2,
        carbs_g: 7,
        fiber_g: 3,
        fat_g: 0.3,
        health_tip: "📸 Typical fresh produce estimate",
        estimated_quantity: 100,
        unit: "g",
      };
    }

    // STEP 6: scale from per‑100‑g to estimated portion
    let scale = 1;
    if (unit === "g") {
      scale = estimatedQuantity / 100;
    } else {
      scale = 1; // pieces assumed already per piece
    }

    const scaled: NutritionData = {
      ...baseData,
      calories: Math.round(baseData.calories * scale),
      protein_g: +(baseData.protein_g * scale).toFixed(1),
      carbs_g: +(baseData.carbs_g * scale).toFixed(1),
      fiber_g: +(baseData.fiber_g * scale).toFixed(1),
      fat_g: +(baseData.fat_g * scale).toFixed(1),
      estimated_quantity: estimatedQuantity,
      unit,
      health_tip: `📸 ${detectedFood} ~ ${estimatedQuantity}${unit === "g" ? "g" : " piece"} ≈ ${Math.round(
        baseData.calories * scale
      )} kcal`,
    };

    return {
      ...scaled,
      food_name: `📸 ${detectedFood}`,
    };
  } catch (error: any) {
    console.error("Vision error:", error.response?.data?.error?.message || error.message);
    return {
      food_name: "📸 Fresh Scan",
      calories: 35,
      protein_g: 2,
      carbs_g: 7,
      fiber_g: 3,
      fat_g: 0.3,
      health_tip: "📸 Fallback estimate (approx. 100 g portion)",
      estimated_quantity: 100,
      unit: "g",
    };
  }
};

export const getFitnessCoachResponse = async (
  history: any[],
  systemInstruction: string,
  profile?: UserPhysicalProfile,
  logs?: FoodLogEntry[]
): Promise<string> => {
  let fullSystemInstruction = systemInstruction;

  if (profile) {
    const macroStr = profile.macroRatio
      ? `${profile.macroRatio.protein}g P / ${profile.macroRatio.carbs}g C / ${profile.macroRatio.fats}g F`
      : "USE STANDARD RATIOS";

    fullSystemInstruction += `\n\n[USER] Weight: ${profile.weight}kg | Goal: ${profile.goal?.replace(
      "_",
      " "
    )} | Macros: ${macroStr}`;
  }

  try {
    const messages = [
      { role: "system", content: fullSystemInstruction },
      ...history.map((msg: any) => ({
        role: msg.role === "user" ? "user" : "assistant",
        content: msg.parts?.[0]?.text || msg.text || "",
      })),
    ];

    const response = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "llama-3.1-8b-instant",
        messages,
        temperature: 0.7,
        max_tokens: 1000,
      },
      { headers: GROQ_HEADERS }
    );

    return response.data.choices[0]?.message?.content || "Try again!";
  } catch (error: any) {
    console.error("Coach error:", error.response?.data || error.message);
    return "Coach online! Ask for Indian veg high protein plans.";
  }
};
