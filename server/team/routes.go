package team

import (
	"server/middleware"

	"github.com/gofiber/fiber/v3"
)

func RegisterRoutes(app *fiber.App) {
	g := app.Group("/api/team")
	g.Use(middleware.RequireAuth)
	g.Post("/createTeam", CreateTeam)
	g.Get("/summary", Summary)
	g.Get("/advanced", Advanced)
	g.Get("/PlayerStats", PlayerStats)
	g.Get("/info", Info)
	g.Get("/:id<int>/info", TeamInfo)
	g.Post("/:id/setPrimary", PrimaryAssign)
	g.Get("/Logo", Logo)
	g.Get("/demos", Demos)
	g.Post("/upload-demo", UploadDemo)
	g.Get("/roster", Roster)
	g.Get("/seasons", Seasons)
	g.Post("/seasons", CreateSeason)
	g.Put("/seasons/:id", EditSeason)
	g.Get("/unassigned", UnassignedPlayers)
	g.Post("/unassigned/resolve", ResolveUnassigned)
	g.Post("/unassigned/dismiss", DismissUnassigned)
	g.Put("/rename", RenameTeam)
}
