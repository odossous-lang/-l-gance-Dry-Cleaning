// Chargé directement depuis un CDN (esm.sh) plutôt que via npm : cet
// environnement de build n'a pas d'accès réseau pour installer des paquets,
// et cela évite d'alourdir le bundle. Le navigateur de l'utilisateur final
// (Netlify) récupère ce petit module au premier chargement de la page.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/* ----------------------------------------------------------------------
   Élégance Dry Cleaning — connexion Supabase (base de données partagée)
   Le Project URL et la clé "publishable" sont sans danger à exposer côté
   navigateur : la sécurité est assurée par les policies RLS définies dans
   supabase_setup.sql (lecture/écriture publiques sur la table edc_kv).
------------------------------------------------------------------------- */
const SUPABASE_URL = "https://tsskznkyvqfpucbelmwr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Op7sZB_46iocx-8iSI4Adw_dCuoyPYS";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

/* Adaptateur compatible avec l'interface { get(key), set(key, value) }
   utilisée ailleurs dans l'app (même forme que window.storage). La colonne
   "value" est de type jsonb ; on y stocke directement la chaîne JSON déjà
   sérialisée par l'appelant (JSON.parse/JSON.stringify côté appelant). */
export const supabaseAdapter = {
  async get(key) {
    const { data, error } = await supabase
      .from("edc_kv")
      .select("value")
      .eq("key", key)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return { value: data.value };
  },
  async set(key, value) {
    const { error } = await supabase
      .from("edc_kv")
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) throw error;
    return { value };
  },
  /* S'abonne aux changements en temps réel pour une clé donnée.
     callback reçoit la nouvelle valeur (chaîne JSON) à chaque mise à jour
     faite depuis un autre appareil/onglet. Retourne une fonction "unsubscribe". */
  subscribe(key, callback) {
    const channel = supabase
      .channel(`edc_kv:${key}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "edc_kv", filter: `key=eq.${key}` },
        (payload) => {
          const row = payload.new || payload.old;
          if (row && typeof row.value !== "undefined") callback(row.value);
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  },
};
