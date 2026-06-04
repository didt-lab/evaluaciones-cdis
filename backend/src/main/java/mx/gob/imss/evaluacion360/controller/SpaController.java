package mx.gob.imss.evaluacion360.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
public class SpaController {

    @RequestMapping(value = { "/", "/dashboard", "/dashboard/**" })
    public String spa() {
        return "forward:/index.html";
    }
}
