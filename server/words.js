const wordPacks = {
  Animals: ["Lion", "Tiger", "Elephant", "Giraffe", "Zebra", "Penguin", "Dolphin", "Eagle"],
  Food: ["Pizza", "Sushi", "Burger", "Tacos", "Pasta", "Ramen", "Steak", "Curry"],
  Places: ["Beach", "Mountain", "Forest", "Desert", "City", "Village", "Island", "Cave"],
  Sports: ["Football", "Basketball", "Tennis", "Swimming", "Boxing", "Cricket", "Golf", "Skiing"],
  Movies: ["Action", "Comedy", "Horror", "Romance", "Thriller", "Animation", "Drama", "Sci-Fi"],
  Jobs: ["Doctor", "Teacher", "Engineer", "Chef", "Pilot", "Artist", "Lawyer", "Farmer"],
};

function getRandomWord(category) {
  const list = wordPacks[category];
  return list[Math.floor(Math.random() * list.length)];
}

module.exports = { wordPacks, getRandomWord };
