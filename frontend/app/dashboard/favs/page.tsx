import { getSavedJobs } from "@/app/actions/favorites";
import { FavsClient } from "./FavsClient";

export default async function FavsPage() {
  const jobs = await getSavedJobs();
  return <FavsClient initialJobs={jobs} />;
}
