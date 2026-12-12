import config from "config";
import express, { Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { globalErrorHandler } from "./common/middlewares/globalErrorHandler";
import categoryRouter from "./category/category-router";
import productRouter from "./product/product-router";

const app = express();
app.disable("x-powered-by");

const ALLOWED_DOMAINS = [
    config.has("frontend.clientUI")
        ? config.get<string>("frontend.clientUI")
        : "http://localhost:3000",
    config.has("frontend.adminUI")
        ? config.get<string>("frontend.adminUI")
        : "http://localhost:5173",
].filter(Boolean);

app.use(
    cors({
        origin: ALLOWED_DOMAINS,
        credentials: true,
    }),
);
app.use(express.json());
app.use(cookieParser());

app.get("/", (req: Request, res: Response) => {
    res.json({ message: "Hello now building the catalog service...Lets go!" });
});

app.use("/categories", categoryRouter);
app.use("/products", productRouter);

app.use(globalErrorHandler);

export default app;
