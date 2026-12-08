const testConfigValues: Record<string, unknown> = {
    "server.port": 5002,
    "kafka.brokers": ["localhost:9092"],
    "kafka.topic": "product",
};

const configMock = {
    has: (key: string) => key in testConfigValues,
    get: <T>(key: string): T => testConfigValues[key] as T,
};

export default configMock;
