import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";

const packageDef = protoLoader.loadSync("calculator.proto");
const grpcObject = grpc.loadPackageDefinition(packageDef).calculator;

function add(call, callback) {
  const { a, b } = call.request;
  callback(null, { result: a + b });
}

function subtract(call, callback) {
  const { a, b } = call.request;
  callback(null, { result: a - b });
}

function multiplyStream(call) {
  const { number } = call.request;
  for (let i = 1; i < 10; i++) {
    call.write({ step: i, result: number * i });
  }
  call.end();
}

function average(call, callback) {
  let sum = 0;
  let count = 0;

  call.on("data", (req) => {
    sum += req.value;
    count++;
  });

  call.on("end", () => {
    const avg = count === 0 ? 0 : sum / count;
    callback(null, { average: avg });
  });
}

function max(call) {
  let currentMax = 0;

  call.on("data", (req) => {
    const newValue = req.value;
    console.log(`[Max] Received: ${newValue}`);
    
    if (newValue > currentMax) {
      currentMax = newValue;
      console.log(`[Max] New Max: ${currentMax}`);
      call.write({ maxValue: currentMax });
    }
  });

  call.on("end", () => {
    console.log("[Max] Client stream ended.");
    call.end();
  });
}

const server = new grpc.Server();
server.addService(grpcObject.calculator.service, {
  Add: add,
  Subtract: subtract,
  MultiplyStream: multiplyStream,
  Average: average,
  Max: max,
});

server.bindAsync(
  "0.0.0.0:50051",
  grpc.ServerCredentials.createInsecure(),
  () => {
    console.log("gRPC server running on port 50051");
  }
);