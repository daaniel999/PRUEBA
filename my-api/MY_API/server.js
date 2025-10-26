const express = require("express");
const cors = require("cors");
const sql = require("mssql");
const fetch = require("node-fetch");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const config = {
  user: process.env.SQL_USER,
  password: process.env.SQL_PASS,
  server: process.env.SQL_SERVER,
  database: process.env.SQL_DB,
  options: {
    encrypt: true,
    trustServerCertificate: true
  }
};

const ML_URL = "https://workspace-transperu-danie-gokhg.eastus2.inference.ml.azure.com/score";
const ML_KEY = process.env.ML_KEY;

app.get("/", (req, res) => {
  res.send("API funcionando");
});

app.get("/clientes", async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query("SELECT * FROM Clientes");
    res.json(result.recordset);
  } catch (error) {
    console.error("Error al obtener clientes:", error);
    res.status(500).json({ error: "Error al conectar a la base de datos", details: error.message });
  }
});


app.get("/modelo", async (req, res) => {
  try {
    const body = {
      input_data: {
        columns: [
          "distancia_km",
          "tipo_vehiculo",
          "tipo_producto",
          "clima",
          "hora_salida"
        ],
        data: [
          [12, "camion", "combustible", "soleado", 8],
          [45, "auto", "ropa", "lluvioso", 22]
        ]
      }
    };

    const ML_URL = "https://workspace-transperu-danie-gokhg.eastus2.inference.ml.azure.com/score";
    const ML_KEY = process.env.ML_KEY || "TU_API_KEY_AQUI";

    if (!ML_KEY) {
      return res.status(400).json({ error: "No se encontró la clave ML_KEY" });
    }

    const response = await fetch(ML_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${ML_KEY}`,
        "azureml-model-deployment": "kindlizardv4k0z30-1"
      },
      body: JSON.stringify(body)
    });

    const text = await response.text();
    console.log("Respuesta Azure ML:", text);

    try {
      const result = JSON.parse(text);
      return res.json(result);
    } catch {
      return res.status(400).json({ error: "Respuesta no válida del modelo", raw: text });
    }

  } catch (error) {
    console.error("Error al consumir modelo:", error);
    res.status(500).json({ error: "Error al llamar al modelo", details: error.message });
  }
});


const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`🚀 Servidor activo en puerto ${PORT}`));
