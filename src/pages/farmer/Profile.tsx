import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, parseError, type Farmer } from "../../api";
import { useLoans, NidPrompt } from "../../hooks";
import { btnCls, inputCls } from "../../ui";
import { COUNTIES } from "../Register";
const schema = z.object({ name: z.string().min(2, "Required"), phoneNumber: z.string().min(9, "Enter a phone number"), county: z.string().min(1, "Select a county"), farmSize: z.coerce.number().positive("Must be above 0"), titleNumber: z.string().optional() });
type F = z.infer<typeof schema>;
export default function Profile() {
  const { nid, setNid } = useLoans();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["profile", nid], enabled: !!nid, queryFn: async () => (await api.get<Farmer>(`/api/farmers/search/${nid}`)).data });
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<F>({ resolver: zodResolver(schema) });
  useEffect(() => { if (q.data) reset({ name: q.data.name, phoneNumber: q.data.phoneNumber, county: q.data.county, farmSize: q.data.farmSize, titleNumber: q.data.titleNumber ?? "" }); }, [q.data, reset]);
  const save = useMutation({
    mutationFn: (v: F) => api.put(`/api/farmers/${q.data!.id}`, v), onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
    onError: (e) => Object.entries(parseError(e).fields).forEach(([k, m]) => setError(k as keyof F, { message: m })),
  });
  const f = (k: keyof F, l: string, t = "text") => <label className="block">{l}<input className={inputCls} type={t} step="any" {...register(k)} />{errors[k] && <span className="text-terra text-sm">{errors[k]!.message}</span>}</label>;
  return (
    <section className="max-w-xl space-y-6">
      <h1 className="font-serif text-3xl text-olive">My profile</h1>
      {!nid && <NidPrompt onSave={setNid} />}
      {q.isError && <p role="alert" className="text-terra">{parseError(q.error).message}</p>}
      {q.data && (
        <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-3">
          <dl className="rounded-2xl bg-sand border border-line p-4 grid grid-cols-2 gap-1 text-sm"><dt>Email</dt><dd>{q.data.email}</dd><dt>Username</dt><dd>{q.data.userName}</dd><dt>National ID</dt><dd className="tabular-nums">{q.data.nationalId}</dd></dl>
          {f("name", "Full name")}{f("phoneNumber", "Phone number")}
          <label className="block">County<select className={inputCls} {...register("county")}>{COUNTIES.map((c) => <option key={c}>{c}</option>)}</select>{errors.county && <span className="text-terra text-sm">{errors.county.message}</span>}</label>
          {f("farmSize", "Farm size (acres)", "number")}{f("titleNumber", "Title deed number")}
          {save.isError && <p role="alert" className="rounded-lg bg-terrabg text-terra p-3">{parseError(save.error).message}</p>}
          {save.isSuccess && <p role="status" className="rounded-lg bg-sage p-3">Profile updated.</p>}
          <button disabled={save.isPending} className={btnCls}>Save changes</button>
        </form>)}
    </section>
  );
}
