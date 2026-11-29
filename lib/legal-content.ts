export type LegalSection = { id:string; title:string; paragraphs:string[]; items?:string[] }
export type LegalDocument = { title:string; introduction:string; sections:LegalSection[] }
export const legalDraftDate = "2026-11-29"
export const legalDisplayDate = "29 novembre 2026"
export const legalContact = "contact@febaco.cd"

export const privacyDocument:LegalDocument = {
  title:"Politique de confidentialité",
  introduction:"La Fédération de Basketball du Congo (FEBACO) explique comment les données personnelles sont utilisées dans son système de gestion sportive et administrative et comment les personnes concernées peuvent exercer leurs droits.",
  sections:[
    {id:"perimetre",title:"1. Objet et personnes concernées",paragraphs:[
      "Cette politique concerne les utilisateurs autorisés du système, les personnes enregistrées dans les dossiers de la FEBACO et les interlocuteurs des structures sportives. Elle couvre les traitements associés aux fonctions effectivement disponibles, ainsi que les publications publiques lorsqu’elles sont expressément autorisées.",
      "La consultation de cette politique ne vaut pas consentement général au traitement ou à la publication de données. L’ouverture d’un compte ou la saisie d’un dossier ne constitue pas davantage une autorisation pour tous les usages possibles."
    ]},
    {id:"responsabilites",title:"2. Responsabilités",paragraphs:[
      "La Fédération de Basketball du Congo détermine les finalités de gestion sportive et administrative et les modalités essentielles d’utilisation des données. Elle constitue l’interlocuteur des personnes concernées pour les traitements relevant de cette gestion.",
      "DS Concept intervient comme prestataire technique dans les limites de la mission qui lui est confiée. Cette intervention ne lui confère pas la propriété des données personnelles et ne le substitue pas à la Fédération dans la définition des finalités. Les responsabilités des autres intervenants dépendent de leur rôle effectif et des engagements qui les encadrent."
    ]},
    {id:"donnees",title:"3. Catégories de données",paragraphs:[
      "Selon la nature du dossier et les fonctions utilisées, le système peut traiter les catégories suivantes. Toutes ces informations ne sont pas requises pour chaque personne ; les champs nécessaires sont identifiés dans le parcours concerné."
    ],items:[
      "Identité : nom, prénoms ou nom complet, date et lieu de naissance, nationalité et informations d’identification prévues pour le dossier.",
      "Coordonnées : adresse, téléphone, adresse e-mail et contacts utiles des structures ou de leurs responsables.",
      "Identifiants : identifiants de personne, références nationales ou internationales et numéros de licence, selon leur fonction respective.",
      "Informations sportives et administratives : qualité d’acteur, fonction, catégorie, rattachements, affiliations, saisons, licences et périodes associées.",
      "Photographies et pièces justificatives lorsqu’elles sont liées à une opération autorisée ; certaines pièces peuvent provenir de dossiers historiques. Leur présence dans un dossier n’autorise pas leur réutilisation pour un autre objet.",
      "Comptes et sécurité : identité professionnelle des utilisateurs, coordonnées de compte, habilitations, périmètres, éléments nécessaires à l’authentification et traces d’opérations ou de tentatives de connexion."
    ]},
    {id:"origines-finalites",title:"4. Origine et utilisation des informations",paragraphs:[
      "Les données proviennent de la saisie directe, de transmissions par des personnes ou structures habilitées et de la reprise de dossiers historiques. La personne qui transmet des informations doit agir dans un cadre autorisé ; son habilitation administrative ne lui permet pas de consentir à tous les usages au nom des personnes enregistrées.",
      "Les informations servent à identifier les acteurs et les structures, gérer les affiliations et les licences, produire les synthèses et justificatifs associés aux opérations disponibles, administrer les accès et assurer le suivi de sécurité. Les contenus destinés à la communication font l’objet d’une autorisation adaptée à leur usage et à leur diffusion.",
      "Chaque traitement doit reposer sur un fondement applicable à sa finalité. Lorsqu’un consentement est nécessaire, il doit être recueilli de manière distincte et appropriée ; il ne résulte pas de la seule lecture de cette page."
    ]},
    {id:"destinataires",title:"5. Accès, communications et publications",paragraphs:[
      "L’accès interne dépend des habilitations et du périmètre de l’utilisateur. Les personnes autorisées ne doivent consulter, extraire ou communiquer que les informations nécessaires à leurs missions. Les prestataires techniques n’interviennent que pour les besoins de leurs prestations, avec un accès limité à ce qui est nécessaire.",
      "Les communications à des structures sportives, partenaires ou autorités doivent répondre à un besoin autorisé et respecter les règles applicables. Les données internes et les informations destinées au public sont distinguées : l’enregistrement dans le système ne rend pas un dossier public. Les coordonnées, pièces d’identité et informations de compte ne deviennent pas publiables du seul fait de leur collecte."
    ]},
    {id:"conservation",title:"6. Conservation : quatre ans",paragraphs:[
      "La durée de conservation retenue est de quatre ans à compter du point de départ applicable. Les données nécessaires à une relation ou à un dossier encore en cours ne sont pas supprimées du seul fait que quatre ans se sont écoulés depuis leur première saisie.",
      "Les modalités de départ proposées pour l’application de cette durée sont les suivantes : quatre ans après la fermeture d’un compte pour ses données de gestion ; quatre ans après la fin de la relation ou la clôture du dossier pour un dossier sportif ou administratif ; quatre ans après la clôture de l’opération pour une pièce qui lui est rattachée. Ces modalités sont soumises à validation institutionnelle avant publication définitive.",
      "À l’échéance, la conservation doit être réexaminée pour organiser la suppression ou l’anonymisation appropriée des données qui ne sont plus nécessaires. Cette règle de durée ne signifie pas que le système exécute déjà une suppression automatique. Les modalités pratiques, y compris le traitement des copies et sauvegardes, doivent permettre son application effective.",
      "Une conservation complémentaire n’est justifiée que pour les données nécessaires à une obligation légale ou à la gestion d’un contentieux, avec un accès restreint et pendant la durée justifiée par ce motif. Elle ne constitue pas une dérogation générale pour conserver tous les dossiers sans limite. Les mécanismes temporaires de session ont une durée propre, plus courte que celle des dossiers."
    ]},
    {id:"mineurs",title:"7. Protection des mineurs",paragraphs:[
      "Les informations destinées aux mineurs doivent être présentées de manière adaptée à leur compréhension. L’intervention du représentant légal est requise lorsque les règles applicables ou la nature de l’opération le nécessitent.",
      "Les personnes habilitées doivent apporter une vigilance particulière aux coordonnées, photographies et pièces des mineurs. Une autorisation de gestion sportive ne doit pas être assimilée à une autorisation générale de publication."
    ]},
    {id:"stockage-securite",title:"8. Stockage, prestataires et sécurité",paragraphs:[
      "Les données sont conservées dans les services de stockage utilisés pour l’exploitation du système. L’accès par compte, la limitation des habilitations, la protection de la session et les contrôles d’opérations contribuent à leur sécurité. Les utilisateurs doivent protéger leurs accès et signaler les incidents.",
      "Aucun dispositif ne garantit une sécurité absolue. La présente politique n’affirme ni une localisation exclusivement nationale des données, ni une absence de transfert international. Les lieux de traitement, les intervenants et les garanties applicables doivent être vérifiés pour l’offre d’exploitation retenue ; toute communication ou tout transfert doit respecter les exigences applicables."
    ]},
    {id:"session-cookies",title:"9. Session, cookies et mesures de consultation",paragraphs:[
      "Un cookie nécessaire à la connexion permet de maintenir la session pendant une durée maximale de huit heures, sous réserve de sa révocation ou de l’invalidation de l’accès. La déconnexion met fin à son utilisation pour cette session. Le blocage de ce mécanisme peut empêcher l’utilisation de l’espace connecté.",
      "Un dispositif de mesure de consultation est intégré à d’autres pages du système. Il peut traiter des informations de navigation et d’environnement technique ; il ne doit pas être présenté comme un mécanisme de session strictement nécessaire. Son périmètre, sa configuration et les éventuels choix requis doivent être vérifiés avant publication définitive. L’ouverture de ces pages juridiques ne déclenche pas le chargement de ce dispositif."
    ]},
    {id:"droits-contact",title:"10. Vos droits et votre contact",paragraphs:[
      "Vous pouvez demander des informations sur l’utilisation de vos données, en obtenir l’accès ou solliciter leur correction. Selon les conditions du droit applicable, vous pouvez également demander leur effacement, la limitation d’un traitement, vous y opposer ou demander la portabilité des données concernées. Lorsqu’un traitement repose sur votre consentement, vous pouvez en demander le retrait, sans remettre en cause les opérations antérieures licites.",
      "Vous pouvez aussi vous renseigner sur les modalités applicables à la gestion de vos données après votre décès. La demande d’effacement n’entraîne pas une suppression inconditionnelle : les obligations légales, la gestion d’un contentieux et les droits d’autres personnes peuvent devoir être pris en compte.",
      "Adressez votre demande à la FEBACO au contact indiqué ci-dessous, en précisant son objet et le dossier concerné. Des éléments proportionnés de vérification de votre identité ou de votre qualité de représentant peuvent être nécessaires. N’envoyez pas votre mot de passe. La demande est traitée selon les conditions et délais légalement applicables ; vous conservez la possibilité de saisir les autorités ou juridictions compétentes."
    ]},
    {id:"mise-a-jour",title:"11. Mise à jour de la politique",paragraphs:[
      "Cette version a été rédigée le 29 novembre 2026. Une modification importante des usages ou de l’information fournie doit faire l’objet d’une information adaptée. Une nouvelle version de cette page ne remplace pas, à elle seule, les démarches, autorisations ou accords nécessaires à un traitement."
    ]}
  ]
}

export const termsDocument:LegalDocument = {
  title:"Conditions d’utilisation",
  introduction:"Les présentes conditions précisent le cadre d’utilisation du système de gestion de la Fédération de Basketball du Congo (FEBACO) et distinguent l’usage du livrable, la propriété du logiciel et les prestations d’exploitation.",
  sections:[
    {id:"objet",title:"1. Objet et fonctions disponibles",paragraphs:[
      "Le système est destiné à la gestion sportive et administrative de la FEBACO par ses utilisateurs autorisés. Il permet notamment la gestion des structures territoriales, des acteurs, des affiliations et des licences, ainsi que les synthèses associées, dans les limites des droits attribués et des fonctions effectivement disponibles.",
      "Un module annoncé comme prochainement disponible n’est pas une fonction livrée et utilisable du seul fait de sa présence dans la navigation. Le périmètre convenu et les documents de livraison servent à identifier les fonctionnalités comprises dans une version donnée."
    ]},
    {id:"acces",title:"2. Comptes, habilitations et protection des accès",paragraphs:[
      "L’espace de gestion est réservé aux comptes autorisés. Les droits sont attribués par bloc fonctionnel et, lorsqu’il s’applique, par périmètre territorial. Ils ne peuvent être déduits de la seule possibilité de voir un lien ou un bouton.",
      "L’utilisateur conserve ses identifiants confidentiels, n’organise pas de partage non autorisé de son compte et signale rapidement toute suspicion de compromission à la FEBACO. Il suit les règles de première connexion et de changement de mot de passe qui lui sont présentées.",
      "Les accès peuvent être adaptés, retirés ou bloqués en application des règles d’habilitation, des engagements applicables ou d’une mesure de sécurité justifiée. Ces opérations doivent être fondées sur une situation identifiable ; les présentes conditions ne créent aucun pouvoir discrétionnaire de suspension au bénéfice du prestataire."
    ]},
    {id:"donnees-usage",title:"3. Utilisation et qualité des données",paragraphs:[
      "L’utilisateur ne saisit ou ne transmet que des informations exactes, pertinentes et obtenues dans un cadre autorisé. Il vérifie les identités, références, rattachements et périodes avant validation et signale les erreurs dont il prend connaissance.",
      "Tout accès, extraction, partage ou modification hors du périmètre autorisé est interdit. L’utilisateur répond des opérations qu’il réalise dans ses habilitations, sans que cette responsabilité dispense les autres intervenants de leurs propres obligations.",
      "Une erreur de saisie doit être distinguée d’un dysfonctionnement technique. Le signalement doit permettre leur examen sans communiquer de mot de passe ni multiplier des tentatives susceptibles d’aggraver l’incident. Une correction doit respecter les droits et les règles de conservation des historiques."
    ]},
    {id:"propriete",title:"4. Propriété du livrable, du logiciel et des contenus",paragraphs:[
      "Le livrable remis à la Fédération de Basketball du Congo demeure son bien. Cette remise n’emporte pas cession du code source, du socle logiciel ou des composants appartenant à DS Concept.",
      "La Fédération dispose du droit d’utiliser le livrable pour les besoins convenus. Le code source et le socle logiciel de DS Concept restent sa propriété et ne sont pas vendus dans la prestation. La remise du livrable ne comprend pas automatiquement celle du dépôt de développement, du code source ou des outils internes ; une remise de sources, si elle est envisagée, nécessite un accord distinct.",
      "La propriété du logiciel ne résulte pas du seul fait qu’un dépôt est ou non accessible. Les données et contenus confiés par la Fédération ou les personnes concernées ne deviennent pas la propriété de DS Concept. Les droits éventuels de tiers sur des composants ou contenus restent préservés.",
      "Les présentes conditions n’instaurent ni redevance supplémentaire, ni durée nouvelle du droit d’usage, ni plafond du nombre d’utilisateurs. La fin d’une prestation de maintenance n’entraîne pas, par elle-même, l’expiration du droit d’utilisation convenu."
    ]},
    {id:"livraison",title:"5. Livraison, version de référence et recette",paragraphs:[
      "La livraison porte sur une version identifiée et un périmètre fonctionnel convenu. La recette, les réserves éventuelles et leur traitement sont déterminés par les documents de livraison et les engagements applicables.",
      "La mise à disposition technique et l’acceptation formelle doivent être distinguées. La mise en ligne ou l’utilisation de l’application ne vaut pas automatiquement acceptation sans réserve et ne remplace pas les formalités convenues."
    ]},
    {id:"hebergement",title:"6. Hébergement et exploitation",paragraphs:[
      "L’application livrée se distingue des services nécessaires à son fonctionnement : hébergement, stockage, accès et autres prestations techniques. Leurs conditions et leurs coûts dépendent de l’offre retenue et des usages ; aucune gratuité permanente ne découle de la livraison initiale.",
      "Une variation de consommation peut résulter des usages, mais aussi d’un dysfonctionnement ou d’un traitement inefficace qui doit être examiné. Elle n’est pas automatiquement imputée au client. Aucune augmentation automatique facturée par DS Concept ni aucun nouvel achat n’est créé par ces conditions sans accord approprié."
    ]},
    {id:"maintenance",title:"7. Maintenance, assistance et évolutions",paragraphs:[
      "La livraison initiale n’emporte pas une maintenance illimitée. Les prestations de maintenance, d’assistance, d’hébergement et d’évolution sont distinctes et définies par les engagements convenus, notamment leur périmètre, leur organisation et, le cas échéant, leur rémunération.",
      "Les présentes conditions ne créent aucune garantie chiffrée de disponibilité ou de délai d’intervention. Elles ne suppriment ni les obligations légales ou contractuelles déjà applicables, ni une garantie existante. Une nouvelle fonctionnalité ou une modification du périmètre relève d’un accord adapté."
    ]},
    {id:"incidents",title:"8. Disponibilité et incidents",paragraphs:[
      "Le fonctionnement peut être affecté par une maintenance, une interruption de connexion, un incident ou une dépendance à un service externe. L’information des interlocuteurs et le traitement des incidents s’organisent selon les moyens et les engagements convenus.",
      "La FEBACO et les prestataires interviennent chacun selon leur rôle. L’utilisateur doit signaler l’incident et éviter les opérations de reprise non autorisées ; cela ne transfère pas vers lui toutes les responsabilités. Les présentes conditions n’excluent pas globalement la responsabilité d’une partie et ne font pas obstacle aux règles impératives applicables."
    ]},
    {id:"confidentialite",title:"9. Confidentialité et données personnelles",paragraphs:[
      "L’utilisateur respecte la confidentialité des informations auxquelles ses fonctions lui donnent accès et ne les réutilise pas pour des finalités non autorisées. Les règles relatives aux données personnelles, à leur conservation et à l’exercice des droits sont présentées dans la Politique de confidentialité, accessible depuis cette page et la connexion.",
      "La consultation de ces documents ne constitue pas un consentement général à tous les traitements ou à toute publication."
    ]},
    {id:"droit-differends",title:"10. Droit applicable et différends",paragraphs:[
      "L’utilisation du système s’inscrit dans le cadre du droit applicable en République démocratique du Congo, sous réserve des dispositions impératives et des engagements valablement convenus entre les parties.",
      "En cas de difficulté, les interlocuteurs concernés sont invités à rechercher une solution amiable en précisant les faits et la demande. Cette démarche n’empêche pas l’exercice des recours légaux et ne crée ni arbitrage obligatoire, ni juridiction exclusive, ni renonciation à un droit."
    ]},
    {id:"evolution",title:"11. Version et évolution des conditions",paragraphs:[
      "Cette version a été rédigée le 29 novembre 2026. Les changements importants doivent faire l’objet d’une information adaptée. De nouvelles obligations ne sont pas réputées acceptées par le seul silence de l’utilisateur ou de la Fédération.",
      "Ces conditions n’ont pas pour objet de modifier rétroactivement un contrat signé, de transférer des droits par une simple publication ou de remplacer les accords nécessaires. Toute évolution contractuelle doit respecter les modalités applicables à l’accord concerné."
    ]}
  ]
}
