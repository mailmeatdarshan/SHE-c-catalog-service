import { Kafka, Producer } from "kafkajs";
import { MessageProducerBroker } from "../common/types/broker";
import logger from "./logger";

export class KafkaProducerBroker implements MessageProducerBroker {
    private producer: Producer;

    constructor(clientId: string, brokers: string[]) {
        const kafka = new Kafka({ clientId, brokers });
        this.producer = kafka.producer();
    }

    /** Connect the Kafka producer to configured brokers. */
    async connect() {
        await this.producer.connect();
    }

    /** Disconnect the Kafka producer gracefully. */
    async disconnect() {
        if (this.producer) {
            await this.producer.disconnect();
        }
    }

    /**
     * Publish a JSON string message to a Kafka topic.
     * @param topic topic name
     * @param message serialized message payload
     */
    async sendMessage(topic: string, message: string) {
        try {
            await this.producer.send({
                topic,
                messages: [{ value: message }],
            });
        } catch (error) {
            logger.error("Failed to send message to Kafka", {
                topic,
                error,
            });
        }
    }
}

export type { MessageProducerBroker };
