import type { Config } from "@netlify/functions";

/** Synchronisation Letterboxd : toutes les heures, appelle la route protégée de l'app. */
export default async () => {
  const base = process.env.URL ?? process.env.DEPLOY_URL;
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) {
    console.error("URL ou CRON_SECRET manquant : synchronisation Letterboxd annulée");
    return;
  }
  const res = await fetch(`${base}/api/cron/letterboxd`, { method: "POST", headers: { Authorization: `Bearer ${secret}` } });
  console.log("Synchronisation Letterboxd :", res.status, await res.text());
};

export const config: Config = { schedule: "0 * * * *" };
