const express = require("express");
const app = express();

app.use(express.json());

app.post("/log", (req, res) => {
    console.log("Received Log:", req.body);
    res.json({ status: "success" });
});

app.listen(3000, () => {
    console.log("Test Server running on port 3000");
});