import { price } from "@/lib/money";
import { products } from "./products";
export type Guide = { slug: string; topic: string; title: string; lead: string; scene: string; design: string; minutes: number; sections: { title: string; text?: string[]; list?: string[] }[]; next: { href: string; label: string } };
const card = products.find((p) => p.kind === "cards")!, site = products.find((p) => p.kind === "website")!;
export const guides: Guide[] = [
  {
    slug: "what-to-write", topic: "Wording", title: "What to write on a wedding invitation", lead: "Six facts, in the right order. Everything else is decoration.", scene: "function-wedding", design: "gulshan", minutes: 4,
    sections: [
      { title: "The six facts", text: ["A guest reads an invitation to learn six things. If one is missing, your mother’s phone rings."], list: ["Who is inviting them", "Who is getting married, with names spelt as the families spell them", "Which function this is", "The day, the date and the year", "The time, and for the wedding both the baraat and the ceremony", "The hall, the area and the city, with a link to the map"] },
      { title: "Whose name comes first", text: ["There is no rule that fits every family. Some put the elders first, some put the bride’s side first when the bride’s family is hosting, and some go by age.", "Settle it before you send us the names. Changing it after a draft uses up a round of changes, and it is the easiest one to avoid."] },
      { title: "Formal or friendly", text: ["Elders expect a full sentence with “request the pleasure of your company”. Friends do not. You can have both: the wedding card can be formal while the sangeet card makes a joke."] },
      { title: "What to leave out", list: ["Your full home address on a card that will be forwarded", "Phone numbers of people who have not agreed to take calls", "Bank details. If you must share them, send them privately", "Three different fonts"] },
    ], next: { href: "/invitation-wording", label: "Write yours with the wording helper" },
  },
  {
    slug: "when-to-send", topic: "Planning", title: "When to send a wedding invitation", lead: "Early enough to book a train, late enough to be remembered.", scene: "table", design: "bundi", minutes: 3,
    sections: [
      { title: "Two messages, not one", text: ["The first message only says the date and the city, so that people can keep it free. The second is the invitation, with everything in it. Sending the full invitation too early means sending it twice."] },
      { title: "A calendar that works for most families", list: ["Four to six months before: the save-the-date, sooner if people fly in from abroad", "Eight weeks before: order the invitation, so there is time to correct it", "Five to six weeks before: send it to people who must travel", "Three to four weeks before: send it to everyone in the city", "One week before: a card for each function, to the people invited to it", "The day before: the map link again. Everyone has lost it"] },
      { title: "Weddings in the season", text: ["In the busy months, trains and hotels fill first. If your date falls near a long weekend or on a popular muhurat, move every step two weeks earlier."] },
    ], next: { href: "/when-to-send", label: "Make your own calendar" },
  },
  {
    slug: "who-to-invite-to-what", topic: "Guests", title: "Who to invite to which function", lead: "How to have a small haldi without hurting anyone.", scene: "function-haldi", design: "jharokha", minutes: 4,
    sections: [
      { title: "Make three lists, not one", text: ["Start with the smallest function and work outwards. Everyone on the haldi list is also on the wedding list, but not the other way round."], list: ["Family: every function", "Friends: the sangeet, the reception, and the wedding if there is room", "Office and neighbours: the reception"] },
      { title: "The trouble with one card", text: ["When a single card lists five functions, everyone who receives it feels invited to all five, or notices that they are not. Either way, someone has to explain."] },
      { title: "Give each list its own link", text: ["With separate links, each group opens an invitation that shows only its own functions. Nothing on the page hints at the rest.", "Links do get forwarded. If a function is truly private, tell people the address yourself."] },
      { title: "Children, plus-ones and helpers", text: ["Say it kindly and say it early. “We have kept two seats for you” is clear and does not sound like a rule."] },
    ], next: { href: "/features", label: "See how guest links work" },
  },
  {
    slug: "sending-on-whatsapp", topic: "Sending", title: "Sending invitations on WhatsApp, politely", lead: "It is quick, everyone has it, and it is easy to get wrong.", scene: "function-sangeet", design: "phulkari", minutes: 3,
    sections: [
      { title: "Call the elders first", text: ["For many families a message alone is not an invitation. Ring them, then send the link so that they have the details. Some will still want a printed card in their hands, with a box of sweets."] },
      { title: "One person, one message", text: ["A message to a group of eighty people invites nobody. Send it to each household, with their name in the first line."] },
      { title: "Write something above the link", list: ["Who you are, if they may not have your number", "Which function the link is for", "When you would like a reply"] },
      { title: "Check it on an old phone", text: ["Open the link on the oldest phone in the family before you send it to two hundred people. If it opens there, it opens everywhere."] },
    ], next: { href: "/wedding/video-invitations", label: "See video invitations" },
  },
  {
    slug: "names-in-two-scripts", topic: "Wording", title: "Writing names in two scripts", lead: "One wrong matra on a wedding card is remembered for thirty years.", scene: "function-mehndi", design: "bagicha", minutes: 3,
    sections: [
      { title: "Spelling is a family decision", text: ["Lakshmi or Laxmi, Chaudhary or Choudhury: in English and in Hindi, only the family knows. Never copy a spelling from a form or an email address."] },
      { title: "How to check a draft", list: ["Send it to one elder from each side, not to the whole group", "Ask them to read the names aloud", "Check the parents’ names as carefully as the couple’s", "Look at the city and the hall as well. Those get misspelt too"] },
      { title: "Letters that break", text: ["Indian scripts join letters together. Some apps and older phones show them apart, with a dotted circle. If you see one, the problem is the font and not your spelling. Tell us, and we fix it."] },
    ], next: { href: "/questions", label: "Which languages we write in" },
  },
  {
    slug: "digital-or-printed", topic: "Planning", title: "Digital, printed or both", lead: "You do not have to choose. Most families should not.", scene: "function-reception", design: "kesar", minutes: 4,
    sections: [
      { title: "What each one does best", list: ["A printed card is a gift. It is kept, and shown to visitors", "A link can be corrected. When the hall changes, the page changes and nobody has to be told twice", "A video is what people forward"] },
      { title: "A sensible split", text: ["Print a small number for elders and for those you visit at home. Send everyone else a link. Use the same design for both, so that they feel like one invitation."] },
      { title: "What it costs with us", text: [`An invitation website is ${price(site.pricePaise)} and a set of function cards is ${price(card.pricePaise)}, tax included. The cards come as pictures and as PDFs that any printer can use. We do not print or post anything ourselves.`] },
    ], next: { href: "/pricing", label: "See all prices" },
  },
];
export const guideBySlug = (slug: string) => guides.find((g) => g.slug === slug);
