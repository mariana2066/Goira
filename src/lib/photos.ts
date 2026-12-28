import barcelonaSmall from '../assets/video/barcelona-small.mp4'
import barcelonaVideo from '../assets/video/barcelona.mp4'
import parisSmall from '../assets/video/paris-small.mp4'
import parisVideo from '../assets/video/paris.mp4'
import { findDestination } from './destinations'

export type Photo = { id: string; src: string; title: string; author: string; page: string; /** What stays in view when the photo is cropped, in % from the left. */ focus: number }

/** Every photo here has this licence. It asks for the author, a link to the licence and a note about changes: see PhotoCredits. */
export const PHOTO_LICENCE = { name: 'CC BY 2.0', href: 'https://creativecommons.org/licenses/by/2.0/' }

const FILES = import.meta.glob<string>('../assets/photos/*.webp', { eager: true, import: 'default' })

/** One photo per destination, from Flickr through the Open Images dataset. The file is src/assets/photos/<id>.webp. */
export const PHOTOS: Photo[] = (
  [
    // The same photo as Italy: it was taken in Amalfi.
    ['amalfi', 'RAINBOW\'S END | amalfi', 'jopetsy', 'https://www.flickr.com/photos/jopetsy/7140909533', 28],
    ['barcelona', 'Casa Amatller et Casa Batllo', 'Frédérique Voisin-Demery', 'https://www.flickr.com/photos/vialbost/17374609014', 76],
    ['paris', 'La Tour Eiffel', 'NoirKitsuné', 'https://www.flickr.com/photos/lilivanili/313403548', 70],
    ['lisbon', 'Lisboa - Alfama', 'mat\'s eye', 'https://www.flickr.com/photos/matte0ne/9587516809', 60],
    ['rome', 'Colosseum', 'Jan Kraus', 'https://www.flickr.com/photos/johny/16216972502', 45],
    ['krakow', 'Wawel Cathedral', 'Chris Brown', 'https://www.flickr.com/photos/zoonabar/3452255884', 38],
    ['carpathians', 'Carpathians', 'Cristian Bortes', 'https://www.flickr.com/photos/bortescristian/4622539954', 50],
    ['lviv', 'Lviv Theatre of Opera and Ballet', 'Jorge Láscar', 'https://www.flickr.com/photos/jlascar/8673869015', 45],
    ['prague', 'Prague Castle Panorama', 'Kevin Poh', 'https://www.flickr.com/photos/kevinpoh/7621698858', 22],
    ['vienna', 'Schloss Schönbrunn', 'Roberto Verzo', 'https://www.flickr.com/photos/verzo/8062024658', 50],
    ['budapest', 'Budapest - April 2003 - Parliament Building Under Repair 2003', 'Gareth Williams', 'https://www.flickr.com/photos/gareth1953/4183012912', 52],
    ['berlin', 'Rotes Rathaus and Fernsehturm Berlin', 'Oh-Berlin.com', 'https://www.flickr.com/photos/oh-berlin/5448575104', 54],
    ['warsaw', '#warsaw old town. #nofilter #warsawa', 'J c', 'https://www.flickr.com/photos/catsper/16500746186', 85],
    ['london', 'Big Ben Tower and the London Eye', 'Justin Ennis', 'https://www.flickr.com/photos/averain/6533128891', 48],
    ['amsterdam', 'Amsterdam Canal', 'Arnie J', 'https://www.flickr.com/photos/73494402@N00/4043306243', 30],
    ['madrid', 'Madrid_Palacio Real', 'Javier Losa', 'https://www.flickr.com/photos/javier_losa/2429318116/', 50],
    ['athens', 'Temple below Acropolis', 'karol m', 'https://www.flickr.com/photos/byrdiegyrl/2896367788', 45],
    ['istanbul', 'Blue Mosque', 'momo', 'https://www.flickr.com/photos/kudumomo/17927670655', 50],
    ['milan', 'Milan Cathedral (Duomo di Milano)', 'Francisco Antunes', 'https://www.flickr.com/photos/vilavelosa/3495261532', 40],
    ['venice', 'Gondolas at Hotel Ca\' Sagredo - Grand Canal - Rialto - Venice Italy Venezia - Creative Commons by gnuckx', 'gnuckx', 'https://www.flickr.com/photos/gnuckx/4733704584', 55],
    ['kyiv', 'Downtown Kyiv', 'Katie Kuksenok', 'https://www.flickr.com/photos/kt_kuksenok/5403487290', 38],
    ['odesa', 'Odessa: Potemkin Stairs', 'Jean & Nathalie', 'https://www.flickr.com/photos/jries/2733343650', 50],
    ['tbilisi', 'Meteki Church, Old Tbilisi, Georgia', 'Carrie Kellenberger', 'https://www.flickr.com/photos/globetrotteri/7520395090', 32],
    ['maldives', 'Wall on Maldives beach', 'Travelbag Ltd', 'https://www.flickr.com/photos/98585738@N07/9389883745', 45],
    ['croatia', 'Beautiful bay on Lastovo, Croatia-5', 'Yacht Rent', 'https://www.flickr.com/photos/yacht-rent/15550018971', 40],
    ['greece', 'Stairs in Oia', 'zolakoma', 'https://www.flickr.com/photos/zolakoma/4929688723', 50],
    ['italy', 'RAINBOW\'S END | amalfi', 'jopetsy', 'https://www.flickr.com/photos/jopetsy/7140909533', 28],
    ['spain', 'Port Sea View - Costa Brava, Spain', 'Thomson Al Fresco', 'https://www.flickr.com/photos/65706232@N04/5981040423', 65],
    ['portugal', 'Porto - Cais da Ribeira 1', 'Áthila Armstrong', 'https://www.flickr.com/photos/athilaarmstrong/342981305', 62],
  ] as const
).map(([id, title, author, page, focus]) => ({ id, title, author, page, focus, src: FILES[`../assets/photos/${id === 'amalfi' ? 'italy' : id}.webp`] }))

const BANNER_FILES = import.meta.glob<string>('../assets/photos/banner/*.webp', { eager: true, import: 'default' })

/**
 * The wide photos on the home page. White text lies straight on them, without a veil,
 * so a photo fits here only if its top left part is calm and dark. No test checks that: look at the page and measure the contrast.
 */
export const BANNER_PHOTOS: (Photo & { /** The same as focus, from the top. */ top: number })[] = (
  [
    ['carpathians', 'Yaremche', 'Denys Zadorozhnyi', 'https://www.flickr.com/photos/zadorozhnyi/3507749577', 30, 48],
  ] as const
).map(([id, title, author, page, focus, top]) => ({ id, title, author, page, focus, top, src: BANNER_FILES[`../assets/photos/banner/${id}.webp`] }))

/** What the home page shows in turn. The first two places are silent looped videos; a picture stands in while one loads and where motion is unwanted. */
export const BANNER_SLIDES: { id: string; src: string; focus: number; top: number | string; video?: { src: string; /** A lighter file for phones. */ small: string } }[] = [
  // The seafront in Barceloneta, given by the product's owner. Its sky is made a deeper blue, so that white text can be read on it.
  { id: 'barcelona', src: BANNER_FILES['../assets/photos/banner/barcelona.webp'], video: { src: barcelonaVideo, small: barcelonaSmall }, focus: 30, top: 100 },
  // The Louvre, given by the product's owner. The clouds behind the text are toned to a soft blue for the same reason; the rest is as filmed.
  // The picture is lifted just to the palace roof, so that as much as possible of the fountain and the people shows below. The 50 is the video's height in % of its width.
  { id: 'paris', src: BANNER_FILES['../assets/photos/banner/paris.webp'], video: { src: parisVideo, small: parisSmall }, focus: 50, top: 'min(0px, max(-6.5cqw, 100cqh - 50cqw))' },
  ...BANNER_PHOTOS,
]

/** Only a destination that we know has a photo: a photo of another place would mislead. */
export function photoOf(destination: string): Photo | undefined {
  const id = findDestination(destination)?.destination.id
  return PHOTOS.find((photo) => photo.id === id)
}
