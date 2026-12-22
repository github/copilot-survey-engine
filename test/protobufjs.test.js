import { createRequire } from "node:module";
import { expect, test } from "@jest/globals";

const require = createRequire(import.meta.url);
const { fromJSON } = require("@grpc/proto-loader");

test("gRPC protobuf messages serialize and deserialize", () => {
  const definition = fromJSON({
    nested: {
      survey: {
        nested: {
          Request: { fields: { count: { type: "int32", id: 1 } } },
          Service: { methods: { Record: { requestType: "Request", responseType: "Request" } } },
        },
      },
    },
  });
  const method = definition["survey.Service"].Record;

  expect(method.requestDeserialize(method.requestSerialize({ count: 42 }))).toEqual({ count: 42 });
});
