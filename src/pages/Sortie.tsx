// MODULE 3 : préparation d'une sortie (paquetage + état du matériel)
import ModulePlaceholder from '../components/ModulePlaceholder'

export default function Sortie() {
  return (
    <ModulePlaceholder
      title="🎒 Préparer une sortie"
      todo={[
        'Choix de la durée, de la difficulté et du moyen (à pied / QrX16)',
        'Calcul automatique des quantités (eau, vivres, batteries)',
        "Vérification de l'état du matériel (charge radio / téléphone, connectique)",
        'Validation bloquée tant qu’un élément obligatoire manque',
      ]}
    />
  )
}
