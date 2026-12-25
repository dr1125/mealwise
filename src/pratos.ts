/** O que a app sabe reconhecer numa fotografia. `en` é a descrição que o modelo compara com a imagem. */
export type PratoFoto = { nome: string; en: string } & (
  | { /** Os valores são os desta receita, por dose de adulto. */ receita: string }
  | { /** Dose habitual, em gramas. */ dose: number; /** Por 100 g: kcal, proteína, hidratos, gordura. */ valores: [number, number, number, number] }
);

const DAS_RECEITAS = `
bacalhau-bras|Bacalhau à Brás|bacalhau a bras, shredded cod with matchstick potatoes and scrambled eggs
bacalhau-natas|Bacalhau com natas|bacalhau com natas, creamy cod gratin
bacalhau-gomes-sa|Bacalhau à Gomes de Sá|bacalhau a gomes de sa, cod with sliced potatoes, onion, olives and boiled egg
bacalhau-lagareiro|Bacalhau à lagareiro|roasted cod with smashed potatoes and olive oil
pataniscas|Pataniscas de bacalhau|cod fritters
arroz-marisco|Arroz de marisco|seafood rice with prawns and mussels
arroz-polvo|Arroz de polvo|octopus rice
polvo-lagareiro|Polvo à lagareiro|roasted octopus with potatoes
ameijoas-bulhao-pato|Amêijoas à Bulhão Pato|clams with garlic and coriander
carne-alentejana|Carne de porco à alentejana|pork with clams and fried potatoes
feijoada|Feijoada|feijoada, bean stew with pork and sausage
jardineira|Jardineira|beef stew with potatoes, carrots and peas
empadao|Empadão de carne|shepherd's pie
bitoque|Bitoque|steak with a fried egg on top, fries and rice
lulas-grelhadas|Lulas grelhadas|grilled squid
dourada-forno|Dourada no forno|whole roasted sea bream fish
caldeirada|Caldeirada de peixe|fish stew
caldo-verde|Caldo verde|caldo verde, green kale soup with chorizo
canja|Canja|chicken soup with rice or noodles
sopa-legumes|Sopa de legumes|vegetable soup
creme-abobora|Creme de abóbora|pumpkin cream soup
creme-ervilhas|Creme de ervilhas|green pea cream soup
gaspacho|Gaspacho|gazpacho, cold tomato soup
sopa-lentilhas|Sopa de lentilhas|lentil soup
carbonara|Massa à carbonara|spaghetti carbonara
bolonhesa|Esparguete à bolonhesa|spaghetti bolognese with meat sauce
massa-pesto|Massa com pesto|pasta with green pesto
massa-camarao|Massa com camarão|pasta with shrimp
esparguete-atum|Esparguete com atum|spaghetti with tuna and tomato
almondegas|Almôndegas|meatballs in tomato sauce
nhoques|Nhoques|gnocchi
risoto-cogumelos|Risoto de cogumelos|mushroom risotto
arroz-frito|Arroz frito|fried rice with egg and vegetables
massa-salteada|Massa salteada oriental|stir-fried noodles
caril-frango|Caril de frango|chicken curry with rice
caril-camarao|Caril de camarão|shrimp curry
caril-grao|Caril de grão|chickpea curry
frango-assado|Frango assado com batatas|roast chicken with potatoes
frango-grelhado|Frango grelhado|grilled chicken breast
arroz-pato-frango|Arroz de forno com frango e chouriço|baked rice with chorizo slices on top
rojoes|Rojões|fried pork cubes
strogonoff|Strogonoff|beef stroganoff
chili|Chili|chili con carne
rolo-carne|Rolo de carne|meatloaf
moussaka|Moussaka|moussaka
ratatouille|Ratatouille|ratatouille
quiche|Quiche|quiche
salmao-batata|Salmão com batata|salmon fillet with potatoes
taca-salmao|Taça de salmão (poke)|salmon poke bowl
salada-cesar|Salada César|caesar salad with chicken
salada-grega|Salada grega|greek salad with feta and olives
salada-quinoa|Salada de quinoa|quinoa salad
tabule|Tabule|tabbouleh
espetadas-caprese|Tomate com mozarela|caprese salad, tomato and mozzarella
rolinhos-primavera|Rolinhos primavera|spring rolls
falafel|Falafel|falafel
hummus|Húmus|hummus
guacamole|Guacamole|guacamole
shakshuka|Ovos em molho de tomate|shakshuka, eggs in tomato sauce
omelete|Omelete|omelette
tortilha|Tortilha de batata|spanish potato omelette
ovos-mexidos|Ovos mexidos|scrambled eggs
ovos-cozidos|Ovos cozidos|boiled eggs
ovos-benedict|Ovos Benedict|eggs benedict
pao-abacate|Tosta de abacate|avocado toast
tosta-mista|Tosta mista|grilled ham and cheese sandwich
sanduiche-frango|Sanduíche de frango|chicken sandwich
pao-atum|Sanduíche de atum|tuna sandwich
bruschetta|Bruschetta|bruschetta with tomato
tacos-peixe|Tacos|tacos
wrap-ovo|Wrap|wrap, burrito
kebab-vaca|Espetada de carne|meat skewers
panquecas-aveia|Panquecas|pancakes
crepes-banana|Crepes|crepes
torradas-francesas|Torradas francesas|french toast
rabanadas|Rabanadas|rabanadas, sugared fried bread slices with cinnamon
papas-aveia|Papas de aveia|oatmeal porridge
granola|Granola com iogurte|yogurt with granola
taca-frutos-vermelhos|Taça de frutos vermelhos|bowl of yogurt with berries
salada-fruta|Salada de fruta|fruit salad
batido-morango|Batido de fruta|pink fruit smoothie
batido-verde|Batido verde|green smoothie
muffins-mirtilo|Queque|blueberry muffin
pao-banana|Pão de banana|banana bread
scones|Scones|scones
arroz-doce|Arroz doce|rice pudding with cinnamon
leite-creme|Leite-creme|creme brulee
maca-assada|Maçã assada|baked apple`;

// Valores médios aproximados.
const OUTROS: [nome: string, en: string, dose: number, ...valores: [number, number, number, number]][] = [
  ['Arroz branco', 'plain white rice', 150, 130, 2.7, 28, 0.3], ['Massa simples', 'plain cooked pasta', 180, 150, 5, 30, 1], ['Batatas fritas', 'french fries', 130, 300, 3.5, 38, 15],
  ['Batata cozida', 'boiled potatoes', 180, 80, 1.8, 17, 0.1], ['Puré de batata', 'mashed potatoes', 180, 105, 2, 15, 4], ['Salada mista', 'green side salad with lettuce and tomato', 120, 35, 1.2, 4, 1.8],
  ['Legumes cozidos', 'steamed vegetables', 150, 35, 2, 5, 0.4], ['Bife', 'beef steak', 130, 190, 27, 0, 9], ['Carne ou frango panado', 'breaded fried cutlet, schnitzel', 150, 250, 18, 15, 13],
  ['Peixe grelhado', 'grilled fish', 150, 130, 23, 0, 4], ['Peixe frito', 'fried fish', 150, 210, 18, 9, 11], ['Sardinhas assadas', 'grilled sardines', 150, 200, 24, 0, 11],
  ['Francesinha', 'francesinha, sandwich covered with melted cheese and beer sauce', 500, 220, 12, 13, 13], ['Cozido à portuguesa', 'cozido, boiled meats, sausages, cabbage and potatoes', 450, 140, 10, 9, 7], ['Leitão assado', 'roast suckling pig', 180, 290, 24, 0, 21],
  ['Hambúrguer no pão', 'hamburger', 220, 250, 13, 21, 13], ['Cachorro-quente', 'hot dog', 180, 250, 10, 22, 13], ['Kebab no pão', 'doner kebab', 350, 215, 12, 20, 10], ['Pizza', 'pizza', 250, 265, 11, 32, 10],
  ['Lasanha', 'lasagna', 350, 140, 8, 12, 7], ['Sushi', 'sushi', 250, 145, 6, 24, 2.5], ['Ramen', 'ramen noodle soup', 500, 90, 5, 12, 2.5], ['Pastéis de bacalhau', 'codfish cakes, oval croquettes', 90, 240, 12, 18, 13],
  ['Rissóis', 'half-moon breaded turnovers', 80, 260, 9, 25, 14], ['Pastel de nata', 'pastel de nata, portuguese custard tart', 60, 300, 5, 38, 14], ['Croissant', 'croissant', 65, 400, 8, 45, 21],
  ['Bolo de chocolate', 'chocolate cake', 90, 380, 5, 50, 18], ['Bolo simples', 'slice of sponge cake', 80, 370, 6, 52, 15], ['Cheesecake', 'cheesecake', 110, 320, 5.5, 28, 21], ['Gelado', 'ice cream', 120, 205, 3.5, 24, 11],
  ['Chocolate', 'chocolate bar', 30, 540, 6, 58, 31], ['Donut', 'doughnut', 60, 420, 5, 48, 23], ['Bolachas', 'cookies', 40, 470, 6, 68, 19], ['Pão', 'bread', 60, 265, 8.5, 51, 2.5],
  ['Torrada com manteiga', 'buttered toast', 70, 340, 8, 45, 14], ['Cereais com leite', 'breakfast cereal with milk', 250, 120, 4, 20, 2.5], ['Iogurte', 'plain yogurt', 125, 75, 4, 9, 2.5],
  ['Maçã', 'apple', 150, 52, 0.3, 13.5, 0.2], ['Banana', 'banana', 110, 90, 1.1, 21, 0.3], ['Laranja', 'orange fruit', 150, 47, 0.9, 10, 0.1], ['Uvas', 'grapes', 130, 68, 0.6, 16, 0.2],
  ['Morangos', 'strawberries', 150, 32, 0.7, 6, 0.3], ['Melancia', 'watermelon', 250, 30, 0.6, 7, 0.2], ['Ananás', 'pineapple', 150, 50, 0.5, 12, 0.1], ['Pera', 'pear', 150, 57, 0.4, 13, 0.1],
  ['Kiwi', 'kiwifruit', 90, 60, 1.1, 12, 0.5], ['Manga', 'mango', 150, 60, 0.8, 13.5, 0.4], ['Queijo', 'cheese', 30, 370, 24, 1, 30], ['Presunto', 'cured ham slices', 40, 240, 28, 0.5, 14],
  ['Batatas fritas de pacote', 'potato chips', 30, 540, 6, 52, 34], ['Pipocas', 'popcorn', 50, 480, 9, 58, 23], ['Frutos secos', 'mixed nuts', 30, 610, 20, 12, 53], ['Azeitonas', 'olives', 30, 150, 1, 1, 15],
];

export const PRATOS: PratoFoto[] = [
  ...DAS_RECEITAS.trim().split('\n').map((l) => { const [receita, nome, en] = l.split('|'); return { receita, nome, en }; }),
  ...OUTROS.map(([nome, en, dose, ...valores]) => ({ nome, en, dose, valores })),
];
/** Só servem para a app dizer que não vê comida. */
export const NAO_E_COMIDA = ['a person', 'an animal', 'a document with text', 'a room or furniture', 'a street or landscape', 'an electronic device', 'an empty plate', 'a car'];
