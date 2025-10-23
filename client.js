import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import readline from "node:readline/promises";

async function main() {
  const packageDef = protoLoader.loadSync("calculator.proto");
  const grpcObject = grpc.loadPackageDefinition(packageDef).calculator;

  const client = new grpcObject.calculator(
    "localhost:50051",
    grpc.credentials.createInsecure()
  );

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const option = await rl.question(
    "1. Add\n2. Subtract\n3. MultiplyStream\n4. Average\n5. Max\nPilih method yang ingin dijalankan (1-5): "
  );

  switch (option) {
    case "1":
      const a_add = parseInt(await rl.question("Masukkan angka pertama (a): "));
      const b_add = parseInt(await rl.question("Masukkan angka kedua (b): "));
      client.Add({ a: a_add, b: b_add }, (error, response) => {
        if (error) {
          console.error("Error:", error);
          return;
        }
        console.log("Hasil Penjumlahan:", response.result);
      });
      break;

    case "2":
      const a_sub = parseInt(await rl.question("Masukkan angka pertama (a): "));
      const b_sub = parseInt(await rl.question("Masukkan angka kedua (b): "));
      client.Subtract({ a: a_sub, b: b_sub }, (error, res) => {
        if (error) {
          console.error("Error:", error);
          return;
        }
        console.log("Subtract result:", res.result);
      });
      break;

    case "3":
      const number_mul = parseInt(await rl.question("Masukkan angka yang akan dikalikan (number): "));
      const stream = client.MultiplyStream({ number: number_mul });
      stream.on("data", (res) => {
        console.log(`(${res.step}) = ${res.result}`);
      });
      stream.on("end", () => console.log("Multiplication table finished"));
      break;

    case "4":
      const numbers_avg_str = await rl.question("Masukkan angka untuk dirata-ratakan, pisahkan dengan koma (contoh: 10,20,30): ");
      const numbers_avg = numbers_avg_str.split(',').map(n => parseInt(n.trim()));

      const avgCall = client.Average((err, res) => {
        if (err) {
          console.error("Error:", err);
          return;
        }
        console.log("Average result:", res.average);
      });
      
      numbers_avg.forEach((num) => avgCall.write({ value: num }));
      avgCall.end();
      break;
      
    case "5":
      const numbers_max_str = await rl.question("Masukkan angka untuk mencari nilai maksimal, pisahkan dengan koma (contoh: 5,1,8,3): ");
      const numbers_max = numbers_max_str.split(',').map(n => parseInt(n.trim()));

      const maxCall = client.Max((err, res) => {
          if (err) {
              console.error("Error:", err);
              return;
          }
      });

      numbers_max.forEach((num) => {
          console.log(`Mengirim: ${num}`);
          maxCall.write({ value: num });
      });

      maxCall.on("data", (res) => {
          console.log(`Maksimum saat ini: ${res.maxValue}`);
      });
      
      maxCall.on("end", () => {
          console.log("Max calculation finished.");
      });

      maxCall.end();
      break;

    default:
      console.log("Pilihan tidak valid!");
      break;
  }
  
  rl.close(); 
}

main();