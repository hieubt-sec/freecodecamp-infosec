const COLLISION_DISTANCE = 24;

class Player {
  constructor({ x, y, score = 0, id }) {
    this.x = x;
    this.y = y;
    this.score = score;
    this.id = id;
  }

  movePlayer(dir, speed) {
    switch (dir) {
      case 'up':
        this.y -= speed;
        break;
      case 'down':
        this.y += speed;
        break;
      case 'left':
        this.x -= speed;
        break;
      case 'right':
        this.x += speed;
        break;
    }
  }

  collision(item) {
    const dx = this.x - item.x;
    const dy = this.y - item.y;
    return Math.sqrt(dx * dx + dy * dy) < COLLISION_DISTANCE;
  }

  calculateRank(arr) {
    const sorted = [...arr].sort((a, b) => b.score - a.score);
    const rank = sorted.findIndex(player => player.id === this.id) + 1;
    return `Rank: ${rank}/${arr.length}`;
  }
}

export default Player;
