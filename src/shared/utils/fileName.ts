/** Last segment of a path or URI: "file:///…/photos/abc.jpg" → "abc.jpg" */
export const fileNameOf = (uri: string) => uri.split('/').pop() ?? uri
