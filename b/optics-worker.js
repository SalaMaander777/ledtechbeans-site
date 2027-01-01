import {createRenderer} from './optics.js?v=6'

let render
self.onmessage = ({data}) => {
  if (data.canvas) render = createRenderer(data.canvas)
  self.postMessage(render(data.frame))
}
