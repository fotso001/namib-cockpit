// MODULE 4 : télé-assistance vie (côté explorateur)
import ModulePlaceholder from '../components/ModulePlaceholder'
import { sendVitals } from '../lib/live'

export default function Vigilance() {
  return (
    <div className="flex flex-col gap-4">
      <ModulePlaceholder
        title="❤️ Vigilance"
        todo={[
          'Test de réflexes (temps de réaction)',
          "Capteurs du téléphone : pas, mouvement, détection d'immobilité / chute",
          'Score de vigilance comparé à la référence de l’explorateur',
          'Envoi automatique au QG',
        ]}
      />
      <button
        className="btn bg-ok text-white"
        onClick={() => sendVitals({ ts: Date.now(), note: 'Signal de vie manuel' })}
      >
        Envoyer un signal de vie au QG
      </button>
    </div>
  )
}
