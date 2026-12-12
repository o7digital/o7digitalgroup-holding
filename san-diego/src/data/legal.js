export const legalIdentity = {
  publisher: 'O7 Digital Consulting SASU',
  director: 'Olivier Steineur',
  siren: '899 748 560',
  siret: '899 748 560 00013',
  address: '10 rue de Penthièvre, 75008 Paris',
  host: 'Vercel Inc.',
  hostAddress: '440 N Barranca Avenue #4133, Covina, CA 91723',
  hostPrivacy: 'https://vercel.com/legal/privacy-notice',
};

export const legal = {
  link: 'Mentions légales|Legal notice|Aviso legal',
  title: 'Mentions légales et politique de confidentialité|Legal notice and privacy policy|Aviso legal y política de privacidad',
  description: 'Informations sur l’éditeur du site o7 Digital Group, son hébergeur et le traitement des demandes de contact.|Information about the o7 Digital Group website publisher, its hosting provider and how contact requests are handled.|Información sobre la entidad editora del sitio o7 Digital Group, su proveedor de alojamiento y el tratamiento de las solicitudes de contacto.',
  publisher: 'Éditeur du site|Website publisher|Entidad editora del sitio',
  director: 'Directeur de la publication|Publication director|Director de la publicación',
  address: 'Siège social|Registered office|Domicilio social',
  france: 'France|France|Francia',
  contact: 'Contact|Contact|Contacto',
  hosting: 'Hébergement|Hosting|Alojamiento',
  hostingText: 'La version en ligne de www.o7digitalgroup.com est hébergée par|The live www.o7digitalgroup.com website is hosted by|La versión en línea de www.o7digitalgroup.com está alojada por',
  unitedStates: 'États-Unis|United States|Estados Unidos',
  hostPrivacy: 'Politique de confidentialité de Vercel|Vercel’s privacy notice|Política de privacidad de Vercel',
  privacy: 'Données personnelles|Personal data|Datos personales',
  draft: 'Le formulaire prépare un brouillon dans votre logiciel de messagerie. Vous décidez de l’envoyer après l’avoir relu.|The contact form prepares a draft in your email app for you to review and send.|El formulario prepara un borrador en tu aplicación de correo para que puedas revisarlo y enviarlo.',
  processing: 'Si vous envoyez le message, O7 Digital Consulting SASU utilise votre adresse e-mail, votre nom, le pays et le motif choisis ainsi que le contenu du message pour répondre à votre demande. Les demandes de contact sont conservées pendant 12 mois.|If you send the message, O7 Digital Consulting SASU uses your email address, name, selected country and topic, and the contents of your message to respond to your request. Contact requests are kept for 12 months.|Si envías el mensaje, O7 Digital Consulting SASU utiliza tu dirección de correo electrónico, tu nombre, el país y el motivo seleccionados y el contenido del mensaje para responder a tu solicitud. Las solicitudes de contacto se conservan durante 12 meses.',
  rights: 'Pour accéder à vos données, les faire rectifier ou demander leur effacement, écrivez à|To request access, correction or deletion of your personal data, email|Para acceder a tus datos, rectificarlos o solicitar su supresión, escribe a',
  chat: 'Dans l’aperçu local, si vous utilisez le chat, votre message et les derniers échanges sont transmis à Olivia IA pour répondre à votre question. Votre acceptation de l’avis de confidentialité est conservée dans votre navigateur pour la durée de l’onglet.|In the local preview, if you use the chat, your message and recent exchanges are sent to Olivia AI to answer your question. Your acceptance of the privacy notice is kept in your browser for the life of the tab.|En la vista previa local, si usas el chat, tu mensaje y los últimos intercambios se envían a Olivia IA para responder a tu pregunta. Tu aceptación del aviso de privacidad se conserva en el navegador mientras la pestaña esté abierta.',
};

export function pagePath(lang, page = 'home') {
  const prefix = lang === 'fr' ? '/' : `/${lang}/`;
  return page === 'legal' ? `${prefix}privacy/` : prefix;
}
