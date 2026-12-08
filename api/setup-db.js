import fs from "fs";
import pool from "./db.js";

const sql = fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8");

await pool.query(sql);
console.log("Tables are ready");
await pool.end();
