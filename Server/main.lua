Vellum.Loader.AsyncJobs.RunAsync(function()
    while true do
        --Log("Loaded vellum menu")
        coroutine.yield()
    end
end)

--[[ 
function OnPlayerWebStatus(pid, status, reason)
    Log("WEB STATUS: " .. status .. " REASON: " .. reason)
    if status == 'ready' then
        Log("WEB READY")
        ShowPlayerWebFrame(pid, "vellum-menu")
    end
end
]]