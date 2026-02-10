import express from "express";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();
const app = express();
app.use(express.json());

const EMAIL = process.env.OFFICIAL_EMAIL;

// ---------- Utility Functions ----------
const fibonacci = (n) => {
  let res = [];
  let a = 0, b = 1;
  for (let i = 0; i < n; i++) {
    res.push(a);
    [a, b] = [b, a + b];
  }
  return res;
};

const isPrime = (n) => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) return false;
  }
  return true;
};

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

const hcf = (arr) => arr.reduce((a, b) => gcd(a, b));

const lcm = (arr) =>
  arr.reduce((a, b) => (a * b) / gcd(a, b));

// ---------- Health API ----------
app.get("/health", (req, res) => {
  res.status(200).json({
    is_success: true,
    official_email: EMAIL
  });
});

// ---------- BFHL API ----------
app.post("/bfhl", async (req, res) => {
  try {
    const body = req.body;

    // Strict validation: exactly ONE key
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1
    ) {
      return res.status(400).json({
        is_success: false,
        official_email: EMAIL
      });
    }

    const key = Object.keys(body)[0];
    let data;

    switch (key) {
      case "fibonacci": {
        const n = body.fibonacci;
        if (!Number.isInteger(n) || n < 0) throw new Error();
        data = fibonacci(n);
        break;
      }

      case "prime": {
        if (!Array.isArray(body.prime)) throw new Error();
        data = body.prime.filter(isPrime);
        break;
      }

      case "lcm": {
        if (!Array.isArray(body.lcm)) throw new Error();
        data = lcm(body.lcm);
        break;
      }

      case "hcf": {
        if (!Array.isArray(body.hcf)) throw new Error();
        data = hcf(body.hcf);
        break;
      }

      case "AI": {
  const prompt = body.AI;
  if (typeof prompt !== "string" || prompt.trim() === "") {
    throw new Error();
  }

  const aiRes = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      contents: [
        {
          parts: [
            {
              text: `Reply with only the exact answer, one word only. No explanation. Question: ${prompt}`
            }
          ]
        }
      ]
    }
  );

  if (
    !aiRes.data ||
    !aiRes.data.candidates ||
    aiRes.data.candidates.length === 0
  ) {
    throw new Error();
  }

  // Clean response and extract last meaningful word
  const rawText = aiRes.data.candidates[0].content.parts[0].text;

  const words = rawText
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .trim()
    .split(/\s+/);

  data = words[words.length - 1]; // ✅ FINAL ANSWER

  break;
}



      default:
        throw new Error();
    }
    res.status(200).json({
      is_success: true,
      official_email: EMAIL,
      data
    });

  } catch (err) {
    res.status(400).json({
      is_success: false,
      official_email: EMAIL
    });
  }
});
// ---------- Server ----------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
