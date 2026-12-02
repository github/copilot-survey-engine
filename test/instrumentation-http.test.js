import { execFileSync } from "node:child_process";
import { test } from "@jest/globals";

test("redacts sensitive query parameters in incoming HTTP spans", () => {
  execFileSync(process.execPath, ["-e", `
    const assert = require("node:assert/strict");
    const { NodeTracerProvider, InMemorySpanExporter, SimpleSpanProcessor } = require("@opentelemetry/sdk-trace-node");
    const { HttpInstrumentation } = require("@opentelemetry/instrumentation-http");
    const exporter = new InMemorySpanExporter();
    const provider = new NodeTracerProvider({ spanProcessors: [new SimpleSpanProcessor(exporter)] });
    provider.register();
    const instrumentation = new HttpInstrumentation();
    instrumentation.setTracerProvider(provider);
    const http = require("node:http");
    const server = http.createServer((request, response) => response.end("ok"));
    server.listen(0, "127.0.0.1", () => {
      http.get(\`http://127.0.0.1:\${server.address().port}/?sig=example-secret&visible=yes\`, response => {
        response.resume();
        response.on("end", () => server.close(async () => {
          const span = exporter.getFinishedSpans().find(span => span.kind === 1);
          assert.ok(span, "expected an incoming server span");
          assert.equal(span.attributes["url.query"], "sig=REDACTED&visible=yes");
          instrumentation.disable();
          await provider.shutdown();
        }));
      });
    });
  `], {
    env: { ...process.env, OTEL_SEMCONV_STABILITY_OPT_IN: "http" },
    timeout: 10000,
  });
});
