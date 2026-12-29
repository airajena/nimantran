/** The five functions we make cards for. The words are advice, not rules: families differ. */
export type FunctionPage = { slug: string; name: string; title: [string, string]; lead: string; about: string[]; also: string; tell: { title: string; text: string }[]; sample: string[]; face: string; designs: string[] };
export const functionPages: FunctionPage[] = [
  {
    slug: "haldi", name: "Haldi", title: ["Haldi invitations", "in every shade of turmeric"], lead: "Small, early and very yellow. The card should warn people about their clothes.",
    about: ["Close family rub turmeric paste on the bride or groom, usually a day before the wedding or on the same morning. It is short, loud and happens at home.", "Because the list is small, many families send this card only to the people who will be in the room. A separate card saves the awkward question from everyone else."],
    also: "Gujarati families may call it pithi, and Bengali families gaye holud. We write the name your family uses.",
    tell: [{ title: "Wear old clothes", text: "Turmeric does not wash out. One line on the card saves a silk sari." }, { title: "Come early", text: "Give the time the paste is ready, not the time breakfast starts." }, { title: "Which house", text: "If both families hold their own, name the house and the lane." }],
    sample: ["Come and turn us yellow.", "Haldi for {one}", "10 am, at home", "Wear something you can throw away."], face: "jharokha", designs: ["jharokha", "phulkari", "kesar"],
  },
  {
    slug: "mehndi", name: "Mehndi", title: ["Mehndi invitations", "in garden green"], lead: "A long, slow afternoon with music. People arrive and leave as they like, so say so.",
    about: ["Mehndi takes hours. The bride sits first, then everyone else queues for a hand. Tell guests when the artists start and when the last hand is done.", "Most families invite friends as well as relatives, so this card often goes to more people than the haldi card."],
    also: "Write mehndi, mehendi or henna. Choose one spelling and we keep it the same everywhere.",
    tell: [{ title: "When the artists finish", text: "“From 3 to 8” is kinder than “3 pm”. Nobody wants to queue for nothing." }, { title: "Sleeves", text: "Suggest short sleeves. Wet mehndi and long cuffs do not mix." }, { title: "Food", text: "Say if there is dinner. Guests with wet hands need to plan." }],
    sample: ["Come with empty hands.", "Mehndi for {one}", "3 pm to 8 pm, in the garden", "Chaat, music and four artists."], face: "bagicha", designs: ["bagicha", "bundi", "dakhan"],
  },
  {
    slug: "sangeet", name: "Sangeet", title: ["Sangeet invitations", "with some noise in them"], lead: "Two families, one stage and a playlist nobody agrees on. The card sets the mood.",
    about: ["The sangeet is an evening of songs and dancing, where the two families often meet properly for the first time.", "Performances run late. Give one time for the doors and one for the first dance, and people will arrive for the part they came to see."],
    also: "If there is a theme or a dress colour, put it on this card and not on the wedding card.",
    tell: [{ title: "The first performance", text: "Guests plan around it, and so do the performers’ mothers." }, { title: "Who is dancing", text: "A line such as “both families are dancing” does more than any photograph." }, { title: "Shoes", text: "On grass or sand, say it. Heels sink." }],
    sample: ["Both families are dancing.", "Sangeet for {one} and {two}", "7 pm, in the courtyard", "First dance at eight. Yes, uncle too."], face: "phulkari", designs: ["rani", "phulkari", "baraat"],
  },
  {
    slug: "wedding", name: "Wedding", title: ["Wedding invitations", "for the day itself"], lead: "The one card that every elder will read twice. Names, times and places must be exactly right.",
    about: ["Wedding cards carry the names of parents and often grandparents, in an order each family cares about. We ask you for that order and keep it.", "There are often two times: when the baraat arrives and when the ceremony begins. Both belong on the card."],
    also: "We leave out religious pictures and verses unless you ask for them, and then we use the ones you send.",
    tell: [{ title: "Two times", text: "The baraat, and the muhurat. Guests come for one or the other." }, { title: "The full address", text: "Hall name, area and city, and a link that opens the map." }, { title: "Names in two scripts", text: "Ask an elder to check the spelling in the draft." }],
    sample: ["With the blessings of our families", "{one} and {two}", "Baraat at 7 pm. Ceremony at 8 pm", "Dinner follows."], face: "gulshan", designs: ["gulshan", "bagicha", "kashida"],
  },
  {
    slug: "reception", name: "Reception", title: ["Reception invitations", "for the widest list"], lead: "Colleagues, neighbours, your father’s college friends. This card travels furthest, so it must stand alone.",
    about: ["Many reception guests are invited to nothing else. They should not have to guess what came before, so the card should make sense by itself.", "With separate links, a colleague who opens the reception invitation sees only the reception. Nothing else is mentioned."],
    also: "If you would rather not have gifts, a short line on this card is the usual place for it.",
    tell: [{ title: "When dinner starts", text: "Guests from work arrive on time. Tell them when there will be food." }, { title: "Parking", text: "It is the largest list. One line on parking saves twenty calls." }, { title: "Until when", text: "An end time is a kindness to anyone with a long drive." }],
    sample: ["Dinner is served from eight.", "The reception of {one} and {two}", "7.30 pm, the great hall", "Your blessings are the only gift we need."], face: "kesar", designs: ["raat", "kesar", "kashida"],
  },
];
export const functionBySlug = (slug: string) => functionPages.find((f) => f.slug === slug);
