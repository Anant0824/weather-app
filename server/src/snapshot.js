// Manual trigger: npm run snapshot  (records today's snapshot for all saved cities)
import { prisma } from './db.js';
import { getWeather } from './weather.js';

const cities = await prisma.savedCity.findMany({ distinct: ['cityName'], select: { cityName: true } });
for (const { cityName } of cities) {
  try {
    await getWeather(cityName);
    console.log('Recorded', cityName);
  } catch (e) {
    console.error(cityName, e.message);
  }
}
await prisma.$disconnect();
