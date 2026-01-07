// Texas Hold'em Phase 2:
// 1) Community cards (burn + flop/turn/river reveal)
// 2) Rotating dealer button (moves each new hand)
// (Hand evaluation intentionally deferred)

const statusElem = document.querySelector(".current-status");
const burnCountElem = document.getElementById("burnCount");

const newHandBtn = document.getElementById("newHandBtn");
const flopBtn = document.getElementById("flopBtn");
const turnBtn = document.getElementById("turnBtn");
const riverBtn = document.getElementById("riverBtn");
const dealerButtonElem = document.getElementById("dealerButton");
const dealerDrawBtn = document.getElementById("dealerDrawBtn");

const NUM_PLAYERS = 9;
const HOLE_CARDS = 2;

const SUITS = [
  { key: "S", symbol: "♠", name: "Spades", color: "black" },
  { key: "H", symbol: "♥", name: "Hearts", color: "red" },
  { key: "D", symbol: "♦", name: "Diamonds", color: "red" },
  { key: "C", symbol: "♣", name: "Clubs", color: "black" },
];

const RANKS = [
  { key: "2", label: "2", value: 2 },
  { key: "3", label: "3", value: 3 },
  { key: "4", label: "4", value: 4 },
  { key: "5", label: "5", value: 5 },
  { key: "6", label: "6", value: 6 },
  { key: "7", label: "7", value: 7 },
  { key: "8", label: "8", value: 8 },
  { key: "9", label: "9", value: 9 },
  { key: "T", label: "10", value: 10 },
  { key: "J", label: "J", value: 11 },
  { key: "Q", label: "Q", value: 12 },
  { key: "K", label: "K", value: 13 },
  { key: "A", label: "A", value: 14 },
];

// Game state
const state = {
  deck: [],
  hands: [],         // [ [card, card], ... ] length 9
  community: [],     // up to 5 cards
  burns: [],         // burned cards
  dealerIndex: -1,   // 0..8 (Seat 1..9), increments each New Hand
  street: "idle",    // idle | preflop | flop | turn | river
  dealerDrawCards: [],  // holds the 9 cards temporarily dealt for dealer draw
  dealerChosen: false,
  handNumber: 0, // 0 before any hands are dealt; increments each New Hand
}; 


newHandBtn.addEventListener("click", startNewHand);
flopBtn.addEventListener("click", revealFlop);
turnBtn.addEventListener("click", revealTurn);
riverBtn.addEventListener("click", revealRiver);
dealerDrawBtn.addEventListener("click", runDealerDraw);


function startNewHand() {
  if (!state.dealerChosen) {
    statusElem.textContent = "Run Dealer Draw first to establish the initial dealer.";
    return;
  }

  // Return dealer-draw cards and reshuffle full deck for the actual hand
  state.deck = createDeck();
  shuffle(state.deck);

  // (Optional) clear the dealer draw cards store
  state.dealerDrawCards = [];

  // Rotate dealer for each NEW hand after the initial draw establishes the first dealer
  /* state.dealerIndex = (state.dealerIndex + 1) % NUM_PLAYERS; */
  
  state.handNumber += 1;

  // Hand #1 uses the dealer chosen by the draw (no rotation).
  // Hand #2+ rotates one seat clockwise each new hand.
  if (state.handNumber > 1) {
    state.dealerIndex = (state.dealerIndex + 1) % NUM_PLAYERS;
  }


  // Rotate dealer button each hand
 /* state.dealerIndex = (state.dealerIndex + 1) % NUM_PLAYERS; */

  // Reset street + piles
  state.deck = createDeck();
  shuffle(state.deck);
  state.hands = dealHands(state.deck, NUM_PLAYERS, HOLE_CARDS);
  state.community = [];
  state.burns = [];
  state.street = "preflop";

  // Render everything
  renderDealerButton(state.dealerIndex);
  renderHands(state.hands);
  renderCommunity(state.community);
  renderBurnCount();

  // Enable street progression
  flopBtn.disabled = false;
  turnBtn.disabled = true;
  riverBtn.disabled = true;

  statusElem.textContent = `New hand dealt. Dealer is Seat ${state.dealerIndex + 1}. Click Flop to reveal the board. Deck remaining: ${state.deck.length}.`;
}

function revealFlop() {
  if (state.street !== "preflop") return;

  burnOne();
  state.community.push(drawOne(), drawOne(), drawOne());
  state.street = "flop";

  renderCommunity(state.community);
  renderBurnCount();

  flopBtn.disabled = true;
  turnBtn.disabled = false;

  statusElem.textContent = `Flop revealed (burned 1). Deck remaining: ${state.deck.length}.`;
}

function revealTurn() {
  if (state.street !== "flop") return;

  burnOne();
  state.community.push(drawOne());
  state.street = "turn";

  renderCommunity(state.community);
  renderBurnCount();

  turnBtn.disabled = true;
  riverBtn.disabled = false;

  statusElem.textContent = `Turn revealed (burned 1). Deck remaining: ${state.deck.length}.`;
}

function revealRiver() {
  if (state.street !== "turn") return;

  burnOne();
  state.community.push(drawOne());
  state.street = "river";

  renderCommunity(state.community);
  renderBurnCount();

  riverBtn.disabled = true;

  statusElem.textContent = `River revealed (burned 1). Board complete. Deck remaining: ${state.deck.length}.`;
}

function burnOne() {
  const burned = drawOne();
  state.burns.push(burned);
}

function drawOne() {
  const card = state.deck.pop();
  if (!card) throw new Error("Deck ran out of cards unexpectedly.");
  return card;
}

function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        rankKey: rank.key,
        rankLabel: rank.label,
        rankValue: rank.value,
        suitKey: suit.key,
        suitSymbol: suit.symbol,
        suitName: suit.name,
        color: suit.color,
        code: `${rank.key}${suit.key}`, // e.g., "AS"
      });
    }
  }
  return deck;
}

// Fisher-Yates shuffle (in-place)
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

function dealHands(deck, numPlayers, cardsPerPlayer) {
  const hands = Array.from({ length: numPlayers }, () => []);
  for (let c = 0; c < cardsPerPlayer; c++) {
    for (let p = 0; p < numPlayers; p++) {
      hands[p].push(drawFrom(deck));
    }
  }
  return hands;
}

function drawFrom(deck) {
  const card = deck.pop();
  if (!card) throw new Error("Deck ran out of cards unexpectedly.");
  return card;
}

/* -------------------- Rendering -------------------- */

/*function renderDealerButton(dealerIndex) {
  // Hide all dealer chips
  for (let i = 1; i <= NUM_PLAYERS; i++) {
    const seat = document.getElementById(`seat-${i}`);
    const chip = seat?.querySelector(".dealer-chip");
    if (chip) chip.hidden = true;
  }

  // Show on current dealer seat
  const dealerSeat = document.getElementById(`seat-${dealerIndex + 1}`);
  const dealerChip = dealerSeat?.querySelector(".dealer-chip");
  if (dealerChip) dealerChip.hidden = false;
} */

function renderDealerButton(dealerIndex) {
  if (!dealerButtonElem) return;

  // Positions along the oval (percent of table) where the dealer button should sit
  // in front of each seat, as shown in your screenshot.
  //
  // Index 0 => Seat 1, 1 => Seat 2, ... 8 => Seat 9
  const ovalPositions = [
    /* Seat 1 */ { left: 62, top: 32 },
    /* Seat 2 */ { left: 70, top: 38 },
    /* Seat 3 */ { left: 74, top: 54 },
    /* Seat 4 */ { left: 69, top: 65 },
    /* Seat 5 */ { left: 50, top: 67 },
    /* Seat 6 */ { left: 32, top: 65 },
    /* Seat 7 */ { left: 26, top: 54 },
    /* Seat 8 */ { left: 29, top: 37 },
    /* Seat 9 */ { left: 38, top: 32 },
  ];

  const pos = ovalPositions[dealerIndex];
  if (!pos) return;

  dealerButtonElem.hidden = false;

  // Center the button at the coordinate
  dealerButtonElem.style.left = `${pos.left}%`;
  dealerButtonElem.style.top = `${pos.top}%`;
  dealerButtonElem.style.transform = "translate(-50%, -50%)";
}

function renderHands(hands) {
  for (let i = 0; i < hands.length; i++) {
    const seatNum = i + 1;
    const seatElem = document.getElementById(`seat-${seatNum}`);
    if (!seatElem) continue;

    const handElem = seatElem.querySelector(".hand");
    if (!handElem) continue;

    // Rebuild exactly 2 items (stable on repeat)
    while (handElem.firstChild) handElem.removeChild(handElem.firstChild);

    for (let c = 0; c < HOLE_CARDS; c++) {
      const card = hands[i][c];
      handElem.appendChild(card ? buildCardElement(card) : buildSlotElement("card-slot"));
    }
  }
}

function renderCommunity(communityCards) {
  const boardSlots = document.querySelectorAll(".community-slot, .community .card");
  const board = document.querySelector(".community");
  if (!board) return;

  // Rebuild exactly 5 items (stable on repeat)
  while (board.firstChild) board.removeChild(board.firstChild);

  for (let i = 0; i < 5; i++) {
    const card = communityCards[i];
    board.appendChild(card ? buildCardElement(card) : buildSlotElement("community-slot"));
  }
}

function renderBurnCount() {
  burnCountElem.textContent = String(state.burns.length);
}

function buildSlotElement(className) {
  const slot = document.createElement("div");
  slot.className = className;
  return slot;
}

function buildCardElement(card) {
  const cardDiv = document.createElement("div");
  cardDiv.className = "card";
  if (card.color === "red") cardDiv.classList.add("red");

  const top = document.createElement("div");
  top.className = "card-top";
  top.innerHTML = `<span>${card.rankLabel}</span><span>${card.suitSymbol}</span>`;

  const mid = document.createElement("div");
  mid.className = "card-suit-big";
  mid.textContent = card.suitSymbol;

  const bottom = document.createElement("div");
  bottom.className = "card-bottom";
  bottom.innerHTML = `<span>${card.rankLabel}</span><span>${card.suitSymbol}</span>`;

  cardDiv.appendChild(top);
  cardDiv.appendChild(mid);
  cardDiv.appendChild(bottom);

  // helpful for debugging
  cardDiv.title = `${card.rankLabel} of ${card.suitName} (${card.code})`;

  return cardDiv;
}

function runDealerDraw() {
  // Prevent re-running
  if (state.dealerChosen) return;

  // Fresh deck for the draw
  state.deck = createDeck();
  shuffle(state.deck);

  // Deal one face-up card to each seat clockwise starting at Seat 1
  state.dealerDrawCards = [];
  for (let i = 0; i < NUM_PLAYERS; i++) {
    state.dealerDrawCards.push(drawOne());
  }

  // Show one card per seat (we'll place it in the first slot; second slot stays blank)
  renderDealerDrawCards(state.dealerDrawCards);

  // Determine winning seat:
  // highest rankValue wins; ties go to the FIRST dealt high card (earliest index)
  const dealerIndex = findDealerIndexFromDraw(state.dealerDrawCards);

  state.dealerIndex = dealerIndex;
  state.dealerChosen = true;

  // Move your single dealer button to that seat (uses your existing coordinate logic)
  renderDealerButton(state.dealerIndex);

  // Enable New Hand now that dealer is set
  newHandBtn.disabled = false;

  // Disable dealer draw (optional but recommended)
  dealerDrawBtn.disabled = true;

  statusElem.textContent =
    `Dealer draw complete. Seat ${dealerIndex + 1} has the highest card and gets the dealer button. Click “New Hand” to shuffle all cards and deal.`;
}

// Finds the dealer seat index based on highest rankValue.
// If a tie exists, the first occurrence wins automatically.
function findDealerIndexFromDraw(drawCards) {
  let bestIndex = 0;
  let bestValue = drawCards[0].rankValue;

  for (let i = 1; i < drawCards.length; i++) {
    const v = drawCards[i].rankValue;
    if (v > bestValue) {
      bestValue = v;
      bestIndex = i;
    }
    // If v === bestValue: do nothing, because earliest occurrence wins
  }

  return bestIndex;
}

// Renders exactly one face-up card per seat for the dealer draw.
function renderDealerDrawCards(drawCards) {
  for (let i = 0; i < NUM_PLAYERS; i++) {
    const seatNum = i + 1;
    const seatElem = document.getElementById(`seat-${seatNum}`);
    if (!seatElem) continue;

    const handElem = seatElem.querySelector(".hand");
    if (!handElem) continue;

    // Clear existing
    while (handElem.firstChild) handElem.removeChild(handElem.firstChild);

    // First slot = face-up draw card
    handElem.appendChild(buildCardElement(drawCards[i]));

    // Second slot = placeholder (keeps layout consistent)
    handElem.appendChild(buildSlotElement("card-slot"));
  }
}
function runDealerDraw() {
  // Create + shuffle a deck for the draw
  state.deck = createDeck();
  shuffle(state.deck);

  // Deal 1 face-up card to each seat clockwise starting at Seat 1
  const drawCards = [];
  for (let i = 0; i < NUM_PLAYERS; i++) {
    drawCards.push(drawOne()); // pops from state.deck
  }

  // Render those draw cards (1 per seat)
  renderDealerDrawCards(drawCards);

  // Determine winner: highest rankValue; ties go to earliest dealt (lowest index)
  state.dealerIndex = findDealerIndexFromDraw(drawCards);

  // Establish dealer; reset hand counter
  state.dealerChosen = true;
  state.handNumber = 0;

  // Place dealer button using your existing “index -> position” logic
  renderDealerButton(state.dealerIndex);

  // UI enablement
  newHandBtn.disabled = false;
  dealerDrawBtn.disabled = true;

  statusElem.textContent =
    `Dealer established: Seat ${state.dealerIndex + 1}. Click “New Hand” to deal Hand #1.`;
}
