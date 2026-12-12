import { createServer } from "node:http";

// Наблюдатель стенда проверяет только заголовки прокси, не возвращает cookie и тело.
createServer((request, response) => {
    const headers = request.headers;
    request.resume();
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(
        JSON.stringify({
            host: headers.host,
            forwarded: headers.forwarded,
            address: headers["x-forwarded-for"],
            real: headers["x-real-ip"],
            origin: headers["x-forwarded-host"],
            scheme: headers["x-forwarded-proto"],
            port: headers["x-forwarded-port"],
        }),
    );
}).listen(3000, "0.0.0.0");
