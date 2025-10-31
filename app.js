import { createServer } from "http";
import { readFile,writeFile } from "fs/promises";
import crypto from "crypto";
import path from "path";

const Data_File = path.join("data","links.json");
const serveFile = async (res, filePath, contentType) => {
    try{
        const data = await readFile(filePath);
        res.writeHead(200, {"Content-Type":contentType});
        res.end(data);
    }catch(error){
        res.writeHead(404, {"Content-Type": "text/plain"});
        res.end("404!! page not found");
    }
};

const loadLinks = async() => {
    try{
        const data = await readFile(Data_File, "utf-8");
        return JSON.parse(data);
    } catch(error){
        if(error.code === "ENOENT"){
            await writeFile(Data_File, JSON.stringify({}));
            return {};
        }
        throw error;
    }
};
const savelinks = async (links) => {
    await writeFile(Data_File, JSON.stringify(links));
}
const server = createServer(async (req, res) =>{
    if (req.method === "GET" && req.url === "/") {
    return serveFile(res, path.join("public", "index.html"), "text/html");
  }

  if (req.method === "GET" && req.url === "/style.css") {
    return serveFile(res, path.join("public", "style.css"), "text/css");
  }

  
  if (req.method === "GET" && req.url.startsWith("/")) {
    const code = req.url.slice(1);
    const links = await loadLinks();
    if (links[code]) {
      res.writeHead(302, { Location: links[code] });
      return res.end();
    }
  }
if(req.method === "POST" && req.url === "/shorten"){
    const links = await loadLinks();

    let body = "";
    req.on("data", (chunk) => (body += chunk));

    req.on("end", async () => {
        console.log(body);
        const{ url, shortCode } = JSON.parse(body);

        if(!url){
            res.writeHead(400, {"Content-Type": "text/plain"});
            return res.end("URL is required");
        }

        const finalShortCode = shortCode || crypto.randomBytes(4).toString("hex");

        if(links[finalShortCode]){
            res.writeHead(400, {"Content-Type": "text/plain"});
            return res.end("Short code already exists. Please choose another.");
        }
        links[finalShortCode] = url;
        await savelinks(links);
        
        res.writeHead(200, {"Content-Type": "application/json"});
        res.end(JSON.stringify({success:true, shortCode:finalShortCode}));
    });
}

});

const PORT = 3001
server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});