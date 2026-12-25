import {fileURLToPath} from 'node:url'

// Pin iztro's date source in both the production build and the browser tests.
// Keep the original lunar-lite helpers available to the adapter itself.
export const koreanDates={
  name:'iztro-korean-dates',
  setup(build){
    build.onResolve({filter:/^lunar-lite$/},args=>{
      if(/[\\/]iztro[\\/]/.test(args.importer))return {path:fileURLToPath(new URL('./src/ziwei/dates.js',import.meta.url))}
    })
  }
}
