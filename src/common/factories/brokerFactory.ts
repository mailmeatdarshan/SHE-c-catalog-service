import config from "config";
import { KafkaProducerBroker } from "../../config/kafka";
import { MessageProducerBroker } from "../types/broker";

let messageProducer: MessageProducerBroker | null = null;

/** Return a shared singleton Kafka producer instance across server and routers. */
export const createMessageProducerBroker = (): MessageProducerBroker => {
    if (!messageProducer) {
        const brokers = config.has("kafka.brokers")
            ? config.get<string[]>("kafka.brokers")
            : ["localhost:9092"];
        messageProducer = new KafkaProducerBroker("catalog-service", brokers);
    }
    return messageProducer;
};
