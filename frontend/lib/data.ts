import { supabase } from "./supabase";

export const getJobs = async () => {
    let { data, error } = await supabase
        .rpc('get_jobs')
    console.log(data);
    console.log("error: ", error)
    if (error) {
        console.error('Error fetching jobs:', error.message);
        return [];
    }

    return data ?? [];
};
export const dataJob = async (id: string) => {
    const { createSupabaseServerClient } = await import("./server");
    const supabaseServer = await createSupabaseServerClient();
    const { data, error } = await supabaseServer.rpc('get_job_by_id', { job_id: id });
    return { data, error };
}