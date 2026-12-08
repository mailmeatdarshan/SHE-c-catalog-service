import config from "config";
import app from "./app";
import logger from "./config/logger";
import { initDb } from "./config/db";
import { createMessageProducerBroker } from "./common/factories/brokerFactory";
import { MessageProducerBroker } from "./common/types/broker";

const startServer = async () => {
    const PORT = config.get<number>("server.port") || 5002;
    let messageProducerBroker: MessageProducerBroker | null = null;
    try {
        await initDb();
        logger.info("Database connected successfully");

        // Connect shared Kafka producer so controllers use the connected instance
        messageProducerBroker = createMessageProducerBroker();
        await messageProducerBroker.connect();
        logger.info("Kafka producer connected successfully");

        app.listen(PORT, () => logger.info(`Listening on port ${PORT}`));
    } catch (err: unknown) {
        if (err instanceof Error) {
            if (messageProducerBroker) {
                await messageProducerBroker.disconnect();
            }
            logger.error(err.message);
            logger.on("finish", () => {
                process.exit(1);
            });
        }
    }
};

void startServer();
