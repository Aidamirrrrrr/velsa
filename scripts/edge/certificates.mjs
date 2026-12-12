import { chmodSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { command } from "../release/docker.mjs";

// Корневой ключ остаётся в закрытом каталоге на хосте. Срок жизни — одни сутки.
export function issueCertificates(directory) {
    const file = (name) => join(directory, name);
    const openssl = (...args) => command("openssl", args, "тестовые сертификаты");
    const key = ["-newkey", "rsa:2048", "-nodes", "-sha256"];
    openssl(
        "req",
        "-new",
        "-x509",
        ...key,
        "-days",
        "1",
        "-subj",
        "/CN=Velsa test CA",
        "-addext",
        "basicConstraints=critical,CA:TRUE,pathlen:0",
        "-addext",
        "keyUsage=critical,keyCertSign,cRLSign",
        "-keyout",
        file("ca.key"),
        "-out",
        file("ca.crt"),
    );
    openssl(
        "req",
        "-new",
        ...key,
        "-subj",
        "/CN=velsa.test",
        "-keyout",
        file("server.key"),
        "-out",
        file("server.csr"),
    );
    writeFileSync(
        file("server.ext"),
        [
            "basicConstraints=critical,CA:FALSE",
            "keyUsage=critical,digitalSignature,keyEncipherment",
            "extendedKeyUsage=serverAuth",
            "subjectAltName=DNS:velsa.test",
        ].join("\n") + "\n",
        { flag: "wx" },
    );
    openssl(
        "x509",
        "-req",
        "-sha256",
        "-days",
        "1",
        "-in",
        file("server.csr"),
        "-CA",
        file("ca.crt"),
        "-CAkey",
        file("ca.key"),
        "-set_serial",
        "1",
        "-extfile",
        file("server.ext"),
        "-out",
        file("server.crt"),
    );
    // Родительский каталог 0700. По одному файлу монтируем только нужному контейнеру.
    for (const name of ["ca.crt", "server.crt", "server.key"]) chmodSync(file(name), 0o444);
}
