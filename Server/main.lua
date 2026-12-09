-- Every script that runs on the Vellum Framework must use Vellum.Loader.AsyncJobs.RunAsync and keep its entire logic within this. Required scripts must have their own RunAsync, and the way to communicate between the 2 would best be done through a API registered with Vellum
-- I am designing Vellum-Menu and all official Vellum scripts in the proper way any script that wants to run on Vellum should be made. So use official Vellum scripts as a guide book when making your own mods.
Vellum.Loader.AsyncJobs.RunAsync(function ()
    -- Any logic that only has to be done once this will not be ran again. Any logic that needs to be ran the entire time the server is up MUST go inside of the while true do loop
    -- Best to use this space to register you API's, functions, variables that need to exist the entire time etc
    local vellumMenu = {}


    ---@param pid integer The players Player ID
    ---@param modName string The name of your mod
    ---@param message table The message you want to send to the web
    function vellumMenu.SendMessage(pid, modName, message)
        if type(message) == "table" then

            -- A lua switch
            local allMessages = {
                ["closemenu"] = function ()
                    SetPlayerWebFocus(pid, "vellum-menu", false, false)
                    HidePlayerWebFrame(pid, "vellum-menu")
                end,
                ["createmenu"] = function ()
                    --
                end
            }

            -- Every option in allMessages will have a function() attached. The function can be blank, but it exists to give certain messages that might require some extra setup or cleanup to run them cleanly and modularly.
            -- and since every option will have a function() attached then allMessages[message.action] will return true because something exists on that option.
            if allMessages[message.action] then
                allMessages[message.action]()
                local sent, sendReason = SendPlayerWebMessage(pid, "vellum-menu", message)
                if not sent then
                    if Vellum.Config.DebugMode then
                        Vellum.Print.PrintLog("White", true, true, "Mod: " .. modName .. " failed to send message to web. Reason: " .. sendReason, "Vellum-Menu", "BrightBlue")
                        return
                    end
                end
            end
        else
            if Vellum.Config.DebugMode then
                Vellum.Print.PrintLog("White", true, true, "Mod: " .. modName .. " failed to send message to web. Message received was not a table.", "Vellum-Menu", "BrightBlue")
                return
            end
        end
    end

    ---@param pid integer The players Player ID
    ---@param modName string The name of your mod
    ---@param menuData table The table containing all the data about the menu you want to create
    function vellumMenu.Create(pid, modName, menuData)
        if type(menuData) == "table" then

            local createMenuMessage = {
                action = "createmenu",
                menuId = menuData.menuid or menuData.menuId,
                enableCloseBtn = menuData.enableCloseBtn,
                config = menuData.config,
                activePage = menuData.activepage or menuData.activePage
            }

            local shown, showReason = ShowPlayerWebFrame(pid, "vellum-menu")
            if not shown then
                if Vellum.Config.DebugMode then
                    Vellum.Print.PrintLog("White", true, true, "Mod: " .. modName .. " failed to create menu using Vellum-Menu. Frame could not be shown.", "Vellum-Menu", "BrightBlue")
                    return
                end
            end
            local focused, focusReason = SetPlayerWebFocus(pid, "vellum-menu", true, true)
            if not focused then
                if Vellum.Config.DebugMode then
                    Vellum.Print.PrintLog("White", true, true, "Mod: " .. modName .. " failed to create menu using Vellum-Menu. Could not set player web focus.", "Vellum-Menu", "BrightBlue")
                    return
                end
            end

            vellumMenu.SendMessage(pid, "Vellum-Menu", createMenuMessage)
        else
            if Vellum.Config.DebugMode then
                Vellum.Print.PrintLog("White", true, true, "Mod: " .. modName .. " failed to create menu using Vellum-Menu. The data received was an improper format.", "Vellum-Menu", "BrightBlue")
                return
            end
        end
    end

    ---@param pid integer The players Player ID
    ---@param modName string The name of your mod
    ---@param elementData table The table containing the new data about the element you want to update. NOTE the elementId MUST remain the same this can NOT change.
    function vellumMenu.UpdateElement(pid, modName, elementData)
        local message = {
            action = "updateelement",
            newElementData = elementData
        }
        local sent, sendReason = SendPlayerWebMessage(pid, "vellum-menu", message)
        if not sent then
            if Vellum.Config.DebugMode then
                Vellum.Print.PrintLog("White", true, true, "Mod: " .. modName .. " failed to send message to Update Element to web. Reason: " .. sendReason, "Vellum-Menu", "BrightBlue")
            end
        end
    end


    Vellum.RegisterAPI("Vellum-Menu", vellumMenu)

    -- Any logic that needs to be done constantly
    -- If you have none you can ommit this loop
    while true do
        coroutine.yield()
    end
end)
