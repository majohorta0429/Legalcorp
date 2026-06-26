import { execSync } from "child_process";

try {
  console.log("=== SYSTEM DIAGNOSTIC ===");
  
  console.log("\n--- Checking gcloud version and components ---");
  try {
    const gcloudVer = execSync("gcloud --version", { encoding: "utf8" });
    console.log(gcloudVer);
  } catch (err: any) {
    console.log("gcloud not available or failed:", err.message);
  }

  console.log("\n--- Checking gcloud auth accounts ---");
  try {
    const authList = execSync("gcloud auth list", { encoding: "utf8" });
    console.log(authList);
  } catch (err: any) {
    console.log("gcloud auth list failed:", err.message);
  }

  console.log("\n--- Checking active gcloud project ---");
  try {
    const activeProject = execSync("gcloud config get-value project", { encoding: "utf8" });
    console.log("Active project:", activeProject.trim());
  } catch (err: any) {
    console.log("gcloud config failed:", err.message);
  }

  console.log("\n--- Trying to get firestore databases via gcloud ---");
  try {
    const dbs = execSync("gcloud firestore databases list --format=json", { encoding: "utf8" });
    console.log("Databases:");
    console.log(dbs);
  } catch (err: any) {
    console.log("gcloud firestore databases list failed:", err.message);
  }

  console.log("\n--- Searching for firestore rules commands ---");
  try {
    const rules = execSync("gcloud firestore indexes composite list --format=json", { encoding: "utf8" });
    console.log("Composite Indexes:", rules);
  } catch (err: any) {
    console.log("gcloud firestore indexes failed:", err.message);
  }

} catch (globalErr: any) {
  console.error("Global error in executor:", globalErr);
}
